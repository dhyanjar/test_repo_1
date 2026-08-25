const contractService = require("../services/contractService");

exports.mintProperty = async (req, res, next) => {
  try {
    const { tokenURI } = req.body;
    if (!tokenURI) {
      return res.status(400).json({ success: false, message: "tokenURI is required" });
    }
    const result = await contractService.mintProperty(tokenURI);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.transferProperty = async (req, res, next) => {
  try {
    const { fromAddress, toAddress, tokenId } = req.body;
    if (!fromAddress || !toAddress || !tokenId) {
      return res.status(400).json({ success: false, message: "fromAddress, toAddress, and tokenId are required" });
    }
    const result = await contractService.transferProperty(fromAddress, toAddress, tokenId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getOwner = async (req, res, next) => {
  try {
    const { tokenId } = req.params;
    const owner = await contractService.getOwner(tokenId);
    res.status(200).json({ success: true, data: { owner } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
