// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title FuelDrop — Pay-it-forward USDC drops
contract FuelDrop {
    struct Drop {
        address from;
        address to;
        uint256 amount;
        string note;
        uint256 timestamp;
    }

    Drop[] public drops;
    mapping(address => uint256[]) public sent;
    mapping(address => uint256[]) public received;
    mapping(address => uint256) public totalSent;
    mapping(address => uint256) public totalReceived;
    uint256 public globalTotal;

    event Dropped(uint256 indexed id, address from, address to, uint256 amount, string note);

    function drop(address to, string calldata note) external payable {
        require(msg.value > 0, "Need USDC");
        require(to != address(0), "Bad address");
        require(to != msg.sender, "Drop to others");
        uint256 id = drops.length;
        drops.push(Drop(msg.sender, to, msg.value, note, block.timestamp));
        sent[msg.sender].push(id);
        received[to].push(id);
        totalSent[msg.sender] += msg.value;
        totalReceived[to] += msg.value;
        globalTotal += msg.value;
        (bool ok,) = to.call{value: msg.value}("");
        require(ok, "Transfer failed");
        emit Dropped(id, msg.sender, to, msg.value, note);
    }

    function getRecent(uint256 count) external view returns (
        address[] memory froms, address[] memory tos, uint256[] memory amounts,
        string[] memory notes, uint256[] memory timestamps
    ) {
        uint256 len = drops.length;
        uint256 n = count > len ? len : count;
        froms = new address[](n);
        tos = new address[](n);
        amounts = new uint256[](n);
        notes = new string[](n);
        timestamps = new uint256[](n);
        for (uint256 i = 0; i < n; i++) {
            Drop storage d = drops[len - 1 - i];
            froms[i] = d.from;
            tos[i] = d.to;
            amounts[i] = d.amount;
            notes[i] = d.note;
            timestamps[i] = d.timestamp;
        }
    }

    function getSentIds() external view returns (uint256[] memory) { return sent[msg.sender]; }
    function getReceivedIds() external view returns (uint256[] memory) { return received[msg.sender]; }
    function total() external view returns (uint256) { return drops.length; }
}
