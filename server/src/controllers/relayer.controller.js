const relayerService = require("../services/relayer.service");

class RelayerController {
  /**
   * Forwards signed meta-transaction via relayer wallet
   */
  static async forwardTransaction(req, res) {
    try {
      const { forwarderAddress, request } = req.body;
      if (!forwarderAddress || !request) {
        return res.status(400).json({ error: "Missing forwarder address or forward request object." });
      }

      const receipt = await relayerService.relayForwardRequest(forwarderAddress, request);
      res.json({
        success: true,
        receipt,
      });
    } catch (err) {
      console.error("Relayer error:", err);
      res.status(500).json({ error: err.message });
    }
  }
}

module.exports = RelayerController;
