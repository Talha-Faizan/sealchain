const { query } = require("../config/database");

class AnalyticsController {
  /**
   * Gas benchmark model comparing individual issuance vs Merkle batch issuance
   * Based on empirical Hardhat gas measurements from hardhat run scripts/benchmark-gas.js
   * - Single certificate on-chain issuance measured: ~105,570 gas
   * - Merkle root batch issuance measured: ~145,324 gas (constant O(1))
   */
  static async getGasBenchmarks(req, res) {
    const SINGLE_ISSUE_GAS = 105570;
    const BATCH_BASE_GAS = 145324;

    const dataPoints = [1, 10, 50, 100, 500, 1000, 5000, 10000].map((count) => {
      const individualTotalGas = SINGLE_ISSUE_GAS * count;
      const merkleBatchGas = BATCH_BASE_GAS;
      const gasPerCert = Math.round(merkleBatchGas / count);
      const savingsPct = count === 1 ? 0 : (((individualTotalGas - merkleBatchGas) / individualTotalGas) * 100).toFixed(2);

      return {
        count,
        individualTotalGas,
        merkleBatchGas,
        gasPerCert,
        savingsPercent: Number(savingsPct),
      };
    });

    res.json({
      success: true,
      singleCertGas: SINGLE_ISSUE_GAS,
      merkleBatchGas: BATCH_BASE_GAS,
      benchmarks: dataPoints,
    });
  }

  /**
   * Platform statistics read directly from PostgreSQL
   */
  static async getPlatformStats(req, res) {
    try {
      const batchesResult = await query("SELECT COUNT(*) as count, COALESCE(SUM(count), 0) as total_certs FROM batches");
      const verificationsResult = await query("SELECT COUNT(*) as count FROM verification_events");
      const institutionsResult = await query("SELECT COUNT(*) as count FROM institutions WHERE status = 'ACTIVE'");

      res.json({
        success: true,
        available: true,
        stats: {
          totalBatches: parseInt(batchesResult.rows[0]?.count || 0),
          totalCertificatesAnchored: parseInt(batchesResult.rows[0]?.total_certs || 0),
          totalVerifications: parseInt(verificationsResult.rows[0]?.count || 0),
          activeInstitutions: parseInt(institutionsResult.rows[0]?.count || 0),
        },
      });
    } catch (err) {
      // If database is not connected, report unavailable truthfully
      res.json({
        success: true,
        available: false,
        message: "Database offline; analytics metrics unavailable",
        stats: {
          totalBatches: 0,
          totalCertificatesAnchored: 0,
          totalVerifications: 0,
          activeInstitutions: 0,
        },
      });
    }
  }
}

module.exports = AnalyticsController;
