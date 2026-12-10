const crypto = require("crypto");

/**
 * IPFS Service integrating with Pinata (supports both JWT and API Key/Secret)
 */
class IpfsService {
  constructor() {
    this.jwt = process.env.PINATA_JWT;
    this.apiKey = process.env.PINATA_API_KEY;
    this.secretKey = process.env.PINATA_SECRET_KEY;
    this.gateway = process.env.PINATA_GATEWAY || "https://gateway.pinata.cloud/ipfs/";
  }

  /**
   * Helper to build Pinata request headers
   */
  getHeaders() {
    // Prefer JWT if present
    if (this.jwt && !this.jwt.startsWith("your_")) {
      return {
        Authorization: `Bearer ${this.jwt.trim()}`,
      };
    }
    // Fallback to API Key + Secret
    if (this.apiKey && this.secretKey && !this.apiKey.startsWith("your_")) {
      return {
        pinata_api_key: this.apiKey.trim(),
        pinata_secret_api_key: this.secretKey.trim(),
      };
    }
    return null;
  }

  /**
   * Pins a JSON object (e.g. W3C Verifiable Credential metadata bundle) to IPFS
   */
  async pinJson(data, name = "metadata.json") {
    const authHeaders = this.getHeaders();

    if (authHeaders) {
      try {
        const response = await fetch("https://api.pinata.cloud/pinning/pinJSONToIPFS", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders,
          },
          body: JSON.stringify({
            pinataMetadata: { name },
            pinataContent: data,
          }),
        });

        if (response.ok) {
          const resData = await response.json();
          return {
            cid: resData.IpfsHash,
            url: `${this.gateway}${resData.IpfsHash}`,
          };
        } else {
          console.warn(`[Pinata Error] ${response.status}: ${response.statusText}`);
        }
      } catch (err) {
        console.warn("[Pinata Network Error]", err.message);
      }
    }

    // Development / Local deterministic simulated CID fallback
    const hash = crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex");
    const simulatedCid = `bafkrei${hash.slice(0, 40)}`;
    return {
      cid: simulatedCid,
      url: `${this.gateway}${simulatedCid}`,
      simulated: true,
    };
  }

  /**
   * Pins binary buffer (e.g. generated certificate PDF)
   */
  async pinBuffer(buffer, filename = "certificate.pdf") {
    const authHeaders = this.getHeaders();

    if (authHeaders) {
      try {
        const formData = new FormData();
        const blob = new Blob([buffer], { type: "application/pdf" });
        formData.append("file", blob, filename);

        const response = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
          method: "POST",
          headers: {
            ...authHeaders,
          },
          body: formData,
        });

        if (response.ok) {
          const resData = await response.json();
          return {
            cid: resData.IpfsHash,
            url: `${this.gateway}${resData.IpfsHash}`,
          };
        } else {
          console.warn(`[Pinata Error] ${response.status}: ${response.statusText}`);
        }
      } catch (err) {
        console.warn("[Pinata Network Error]", err.message);
      }
    }

    const hash = crypto.createHash("sha256").update(buffer).digest("hex");
    const simulatedCid = `bafybei${hash.slice(0, 40)}`;
    return {
      cid: simulatedCid,
      url: `${this.gateway}${simulatedCid}`,
      simulated: true,
    };
  }
}

module.exports = new IpfsService();
