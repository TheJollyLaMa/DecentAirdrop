// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

/// @notice Pass-through airdrops on Base. Tokens move sender -> recipient; nothing is held here.
/// @dev Prototype policy: the owner can recover any asset forced into this contract.
contract DecentAirdropV1 {
    uint256 public constant MAX_RECIPIENTS = 500;
    address public owner;
    uint256 private entered;

    event NativeAirdropSent(address indexed sender, address[] recipients, uint256 amount, string campaignName);
    event TokenAirdropSent(address indexed sender, address token, address[] recipients, uint256[] amounts, string campaignName);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event PrototypeRecovered(address indexed asset, address indexed to, uint256 amount);

    constructor() {
        owner = msg.sender;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    modifier nonReentrant() {
        require(entered == 0, "Reentrant call");
        entered = 1;
        _;
        entered = 0;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    /// @param amounts amounts[t][w] is what wallet w receives of token t.
    /// @param nativeAmount native coin per wallet; msg.value must equal nativeAmount * wallets.length.
    function sendAirdrop(
        address[] calldata wallets,
        address[] calldata tokens,
        uint256[][] calldata amounts,
        uint256 nativeAmount,
        string calldata campaignName
    ) external payable nonReentrant {
        uint256 count = wallets.length;
        require(count > 0 && count <= MAX_RECIPIENTS, "Invalid recipient count");
        require(bytes(campaignName).length > 0 && bytes(campaignName).length <= 256, "Invalid campaign");
        require(tokens.length == amounts.length, "Token/amount mismatch");
        require(nativeAmount > 0 || tokens.length > 0, "Nothing to send");
        require(msg.value == nativeAmount * count, "Incorrect native value");
        for (uint256 w; w < count; ++w) {
            require(wallets[w] != address(0) && wallets[w] != address(this), "Invalid recipient");
        }

        for (uint256 t; t < tokens.length; ++t) {
            _sendToken(tokens[t], wallets, amounts[t], campaignName);
        }

        if (nativeAmount > 0) {
            for (uint256 w; w < count; ++w) {
                (bool ok,) = payable(wallets[w]).call{value: nativeAmount}("");
                require(ok, "Native transfer failed");
            }
            emit NativeAirdropSent(msg.sender, wallets, nativeAmount, campaignName);
        }
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Invalid owner");
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    function recoverPrototype(address asset, address to, uint256 amount) external onlyOwner nonReentrant {
        require(to != address(0) && to != address(this), "Invalid recipient");
        if (asset == address(0)) {
            (bool ok,) = payable(to).call{value: amount}("");
            require(ok, "Native transfer failed");
        } else {
            _call(asset, abi.encodeWithSignature("transfer(address,uint256)", to, amount));
        }
        emit PrototypeRecovered(asset, to, amount);
    }

    function _sendToken(address token, address[] calldata wallets, uint256[] calldata amounts, string calldata campaignName) private {
        require(token.code.length > 0, "Invalid token");
        require(amounts.length == wallets.length, "Amount count mismatch");
        for (uint256 w; w < wallets.length; ++w) {
            require(amounts[w] > 0, "Zero amount");
            _transferFrom(token, msg.sender, wallets[w], amounts[w]);
        }
        emit TokenAirdropSent(msg.sender, token, wallets, amounts, campaignName);
    }

    function _transferFrom(address token, address from, address to, uint256 amount) private {
        uint256 before = _balance(token, to);
        _call(token, abi.encodeWithSignature("transferFrom(address,address,uint256)", from, to, amount));
        require(_balance(token, to) == before + amount, "Non-exact token");
    }

    function _balance(address token, address account) private view returns (uint256) {
        (bool ok, bytes memory data) = token.staticcall(abi.encodeWithSignature("balanceOf(address)", account));
        require(ok && data.length == 32, "Invalid balance");
        return abi.decode(data, (uint256));
    }

    function _call(address token, bytes memory data) private {
        (bool ok, bytes memory result) = token.call(data);
        require(ok && (result.length == 0 || (result.length == 32 && abi.decode(result, (bool)))), "Token transfer failed");
    }
}
