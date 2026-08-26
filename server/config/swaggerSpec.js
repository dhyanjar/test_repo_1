const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "RentVerse Real Estate & Smart Contract API",
    version: "1.0.0",
    description: `Comprehensive API documentation for RentVerse Real Estate Platform.
Includes on-chain Web3 ERC-721 NFT deed minting, multi-party Escrow settlement protocols, properties catalog, user authentication, and order/payment management.`,
    contact: {
      name: "RentVerse Development Team",
      email: "support@rentverse.com"
    }
  },
  servers: [
    {
      url: "/",
      description: "Current Server (Relative)"
    },
    {
      url: "http://localhost:3000",
      description: "Local Development Server"
    }
  ],
  tags: [
    {
      name: "Smart Contracts - RealEstate NFT",
      description: "ERC-721 Property Deed Minting, Ownership Queries, and Token Transfers"
    },
    {
      name: "Smart Contracts - Escrow Protocol",
      description: "Decentralized Escrow vault, down payments, inspections, approvals, and atomic final settlement"
    },
    {
      name: "Users & Authentication",
      description: "JWT-based authentication, user profiles, passwords, and admin user administration"
    },
    {
      name: "Properties & Catalog",
      description: "Real estate property listings, search filters, reviews, and admin property management"
    },
    {
      name: "Orders & Bookings",
      description: "Property bookings, order lifecycle, and user/admin order history"
    },
    {
      name: "Payments",
      description: "Payment processing gateway, status queries, and transaction webhooks"
    },
    {
      name: "System",
      description: "Health check and schema inspection endpoints"
    }
  ],
  paths: {
    "/ping": {
      get: {
        summary: "Service Health Check",
        tags: ["System"],
        description: "Checks if the API server is online.",
        responses: {
          "200": {
            description: "Server is healthy",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    status: { type: "string", example: "ok" },
                    timestamp: { type: "string", example: "2026-08-26T12:00:00.000Z" }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/contract/mint": {
      post: {
        summary: "Mint Property NFT Deed",
        tags: ["Smart Contracts - RealEstate NFT"],
        description: "Mints an ERC-721 property deed NFT on-chain with IPFS metadata URI.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["tokenURI"],
                properties: {
                  tokenURI: {
                    type: "string",
                    example: "https://ipfs.io/ipfs/QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
                    description: "IPFS or HTTP URI pointing to property deed metadata JSON"
                  }
                }
              }
            }
          }
        },
        responses: {
          "201": {
            description: "Property NFT minted successfully",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ApiResponse"
                }
              }
            }
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "503": { $ref: "#/components/responses/BlockchainRpcError" }
        }
      }
    },
    "/api/contract/transfer": {
      post: {
        summary: "Transfer Property NFT Deed",
        tags: ["Smart Contracts - RealEstate NFT"],
        description: "Transfers an on-chain property deed NFT from one wallet address to another.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["fromAddress", "toAddress", "tokenId"],
                properties: {
                  fromAddress: { type: "string", example: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266" },
                  toAddress: { type: "string", example: "0x90F79bf6EB2c4f870365E785982E1f101E93b906" },
                  tokenId: { type: "integer", example: 1 }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Title transfer confirmed on-chain" },
          "400": { $ref: "#/components/responses/ValidationError" }
        }
      }
    },
    "/api/contract/total-supply": {
      get: {
        summary: "Get Total Properties Minted",
        tags: ["Smart Contracts - RealEstate NFT"],
        description: "Returns the total number of property deed NFTs tokenized across the platform (cached).",
        responses: {
          "200": {
            description: "Total supply count",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        totalSupply: { type: "integer", example: 4 }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/contract/owner/{tokenId}": {
      get: {
        summary: "Get On-Chain Property Owner",
        tags: ["Smart Contracts - RealEstate NFT"],
        parameters: [
          {
            name: "tokenId",
            in: "path",
            required: true,
            schema: { type: "integer", example: 1 }
          }
        ],
        responses: {
          "200": { description: "Owner address returned successfully" },
          "404": { description: "Property token not found / nonexistent" }
        }
      }
    },
    "/api/contract/metadata/{tokenId}": {
      get: {
        summary: "Get Property IPFS Metadata URI",
        tags: ["Smart Contracts - RealEstate NFT"],
        parameters: [
          {
            name: "tokenId",
            in: "path",
            required: true,
            schema: { type: "integer", example: 1 }
          }
        ],
        responses: {
          "200": { description: "Token URI returned successfully" }
        }
      }
    },
    "/api/contract/property/{tokenId}": {
      get: {
        summary: "Get Combined Property Details",
        tags: ["Smart Contracts - RealEstate NFT"],
        description: "Combines owner, metadata URI, and smart contract addresses into a single high-performance cached read.",
        parameters: [
          {
            name: "tokenId",
            in: "path",
            required: true,
            schema: { type: "integer", example: 1 }
          }
        ],
        responses: {
          "200": { description: "Full property details returned successfully" }
        }
      }
    },
    "/api/contract/escrow/config": {
      get: {
        summary: "Get Escrow System Configuration",
        tags: ["Smart Contracts - Escrow Protocol"],
        description: "Returns deployed contract addresses (RealEstate, Escrow) and designated party addresses (Seller, Inspector, Lender, Buyer).",
        responses: {
          "200": { description: "Contract and role configuration" }
        }
      }
    },
    "/api/contract/escrow/status/{nftId}": {
      get: {
        summary: "Get Escrow Deal Status & Settlement Readiness",
        tags: ["Smart Contracts - Escrow Protocol"],
        description: "Fetches live deal status, escrow vault balance, inspection status, 3-party approvals, and settlement readiness.",
        parameters: [
          {
            name: "nftId",
            in: "path",
            required: true,
            schema: { type: "integer", example: 1 }
          }
        ],
        responses: {
          "200": { description: "Comprehensive escrow deal state" }
        }
      }
    },
    "/api/contract/escrow/list": {
      post: {
        summary: "List Property in Escrow Vault",
        tags: ["Smart Contracts - Escrow Protocol"],
        description: "Locks the property deed NFT inside the Escrow contract and sets financial terms.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["nftId", "buyerAddress", "purchasePrice", "escrowAmount"],
                properties: {
                  nftId: { type: "integer", example: 1 },
                  buyerAddress: { type: "string", example: "0x90F79bf6EB2c4f870365E785982E1f101E93b906" },
                  purchasePrice: { type: "string", example: "10.0", description: "Purchase price in ETH" },
                  escrowAmount: { type: "string", example: "2.0", description: "Earnest deposit required in ETH" }
                }
              }
            }
          }
        },
        responses: {
          "201": { description: "Property listed and locked into Escrow" },
          "400": { $ref: "#/components/responses/ValidationError" }
        }
      }
    },
    "/api/contract/escrow/deposit-earnest": {
      post: {
        summary: "Deposit Earnest Down Payment",
        tags: ["Smart Contracts - Escrow Protocol"],
        description: "Buyer deposits earnest ETH into the Escrow contract vault.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["nftId", "amount"],
                properties: {
                  nftId: { type: "integer", example: 1 },
                  amount: { type: "string", example: "2.0", description: "Earnest ETH amount" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Earnest deposit received into Escrow" }
        }
      }
    },
    "/api/contract/escrow/update-inspection": {
      post: {
        summary: "Update Property Inspection Status",
        tags: ["Smart Contracts - Escrow Protocol"],
        description: "Authorized inspector confirms whether the physical property passed physical inspection.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["nftId", "passed"],
                properties: {
                  nftId: { type: "integer", example: 1 },
                  passed: { type: "boolean", example: true }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Inspection status updated on-chain" }
        }
      }
    },
    "/api/contract/escrow/approve": {
      post: {
        summary: "Grant Deal Approval / Fund Mortgage",
        tags: ["Smart Contracts - Escrow Protocol"],
        description: "Buyer, Seller, or Lender grants sale approval. If lender specifies `loanAmount`, mortgage ETH is transferred to Escrow vault.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["nftId", "role"],
                properties: {
                  nftId: { type: "integer", example: 1 },
                  role: { type: "string", enum: ["buyer", "seller", "lender"], example: "lender" },
                  loanAmount: { type: "string", example: "8.0", description: "Optional mortgage loan amount in ETH" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Sale approval granted" }
        }
      }
    },
    "/api/contract/escrow/fund": {
      post: {
        summary: "Directly Fund Escrow Vault Balance",
        tags: ["Smart Contracts - Escrow Protocol"],
        description: "Transfers ETH directly to the Escrow contract address to fulfill purchase price balance.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["nftId", "amount"],
                properties: {
                  nftId: { type: "integer", example: 1 },
                  amount: { type: "string", example: "8.0" },
                  role: { type: "string", enum: ["buyer", "seller", "lender"], default: "lender" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Funds transferred to Escrow vault" }
        }
      }
    },
    "/api/contract/escrow/finalize": {
      post: {
        summary: "Finalize Sale (Atomic Settlement)",
        tags: ["Smart Contracts - Escrow Protocol"],
        description: "Executes atomic settlement on-chain: transfers purchase ETH to Seller and transfers Property NFT Deed to Buyer.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["nftId"],
                properties: {
                  nftId: { type: "integer", example: 1 }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Atomic settlement completed successfully" }
        }
      }
    },
    "/api/contract/escrow/cancel": {
      post: {
        summary: "Cancel Escrow Deal & Disburse Refund",
        tags: ["Smart Contracts - Escrow Protocol"],
        description: "Cancels deal if inspection fails and refunds earnest money to the buyer.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["nftId"],
                properties: {
                  nftId: { type: "integer", example: 1 }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Escrow deal cancelled and refund processed" }
        }
      }
    },
    "/api/user/register": {
      post: {
        summary: "Register New User",
        tags: ["Users & Authentication"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                  name: { type: "string", example: "John Doe" },
                  email: { type: "string", format: "email", example: "john@example.com" },
                  password: { type: "string", format: "password", example: "SecurePass123!" },
                  avatar: { type: "string", example: "https://example.com/avatar.png" }
                }
              }
            }
          }
        },
        responses: {
          "201": { description: "User registered successfully, sets authentication cookie" }
        }
      }
    },
    "/api/user/login": {
      post: {
        summary: "User Login",
        tags: ["Users & Authentication"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", format: "email", example: "john@example.com" },
                  password: { type: "string", format: "password", example: "SecurePass123!" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Login successful, returns JWT token & sets auth cookie" }
        }
      }
    },
    "/api/user/logout": {
      get: {
        summary: "User Logout",
        tags: ["Users & Authentication"],
        responses: {
          "200": { description: "Logged out successfully and cleared token cookie" }
        }
      }
    },
    "/api/user/me": {
      get: {
        summary: "Get Current Authenticated User Profile",
        tags: ["Users & Authentication"],
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: {
          "200": { description: "Current user profile data" },
          "401": { description: "Unauthorized" }
        }
      }
    },
    "/api/product/products": {
      get: {
        summary: "Get All Listed Properties (with search & pagination)",
        tags: ["Properties & Catalog"],
        parameters: [
          { name: "keyword", in: "query", schema: { type: "string" }, description: "Search by property title/location" },
          { name: "category", in: "query", schema: { type: "string" }, description: "Property category filter" },
          { name: "price[gte]", in: "query", schema: { type: "number" }, description: "Minimum price" },
          { name: "price[lte]", in: "query", schema: { type: "number" }, description: "Maximum price" },
          { name: "page", in: "query", schema: { type: "integer", default: 1 }, description: "Page number" }
        ],
        responses: {
          "200": { description: "List of properties matching filters" }
        }
      }
    },
    "/api/product/product/{id}": {
      get: {
        summary: "Get Property Details by MongoDB ID",
        tags: ["Properties & Catalog"],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } }
        ],
        responses: {
          "200": { description: "Detailed property data" },
          "404": { description: "Property not found" }
        }
      }
    },
    "/api/order/orders/me": {
      get: {
        summary: "Get My Orders / Bookings",
        tags: ["Orders & Bookings"],
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: {
          "200": { description: "User order history" }
        }
      }
    },
    "/api/payment/payment/process": {
      post: {
        summary: "Initiate Payment Transaction",
        tags: ["Payments"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["amount", "email", "phoneNo"],
                properties: {
                  amount: { type: "number", example: 500 },
                  email: { type: "string", example: "user@example.com" },
                  phoneNo: { type: "string", example: "9876543210" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Payment order initiated" }
        }
      }
    }
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT"
      },
      cookieAuth: {
        type: "apiKey",
        in: "cookie",
        name: "token"
      }
    },
    schemas: {
      ApiResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string", example: "Operation executed successfully" },
          data: { type: "object" }
        }
      },
      ErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          error: { type: "string", example: "Detailed explanation of failure" }
        }
      }
    },
    responses: {
      ValidationError: {
        description: "Bad Request / Parameter Validation Failed",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ErrorResponse" }
          }
        }
      },
      BlockchainRpcError: {
        description: "Blockchain Node Offline or Unreachable",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ErrorResponse" }
          }
        }
      }
    }
  }
};

module.exports = swaggerSpec;
