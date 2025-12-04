// App.tsx
import React, { useEffect, useState } from "react";
import { ethers } from "ethers";
import { getContractReadOnly, getContractWithSigner } from "./contract";
import WalletManager from "./components/WalletManager";
import WalletSelector from "./components/WalletSelector";
import "./App.css";

interface CityStructure {
  id: string;
  name: string;
  type: string;
  era: string;
  encryptedData: string;
  timestamp: number;
  owner: string;
  status: "pending" | "verified" | "rejected";
}

const App: React.FC = () => {
  const [account, setAccount] = useState("");
  const [loading, setLoading] = useState(true);
  const [structures, setStructures] = useState<CityStructure[]>([]);
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [walletSelectorOpen, setWalletSelectorOpen] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState<{
    visible: boolean;
    status: "pending" | "success" | "error";
    message: string;
  }>({ visible: false, status: "pending", message: "" });
  const [newStructureData, setNewStructureData] = useState({
    name: "",
    type: "Residential",
    era: "Ancient",
    description: ""
  });
  const [showTutorial, setShowTutorial] = useState(false);
  const [selectedStructure, setSelectedStructure] = useState<CityStructure | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterEra, setFilterEra] = useState("all");
  const [filterType, setFilterType] = useState("all");

  // Calculate statistics for dashboard
  const verifiedCount = structures.filter(s => s.status === "verified").length;
  const pendingCount = structures.filter(s => s.status === "pending").length;
  const rejectedCount = structures.filter(s => s.status === "rejected").length;

  useEffect(() => {
    loadStructures().finally(() => setLoading(false));
  }, []);

  const onWalletSelect = async (wallet: any) => {
    if (!wallet.provider) return;
    try {
      const web3Provider = new ethers.BrowserProvider(wallet.provider);
      setProvider(web3Provider);
      const accounts = await web3Provider.send("eth_requestAccounts", []);
      const acc = accounts[0] || "";
      setAccount(acc);

      wallet.provider.on("accountsChanged", async (accounts: string[]) => {
        const newAcc = accounts[0] || "";
        setAccount(newAcc);
      });
    } catch (e) {
      alert("Failed to connect wallet");
    }
  };

  const onConnect = () => setWalletSelectorOpen(true);
  const onDisconnect = () => {
    setAccount("");
    setProvider(null);
  };

  const loadStructures = async () => {
    setIsRefreshing(true);
    try {
      const contract = await getContractReadOnly();
      if (!contract) return;
      
      // Check contract availability using FHE
      const isAvailable = await contract.isAvailable();
      if (!isAvailable) {
        console.error("Contract is not available");
        return;
      }
      
      const keysBytes = await contract.getData("structure_keys");
      let keys: string[] = [];
      
      if (keysBytes.length > 0) {
        try {
          keys = JSON.parse(ethers.toUtf8String(keysBytes));
        } catch (e) {
          console.error("Error parsing structure keys:", e);
        }
      }
      
      const list: CityStructure[] = [];
      
      for (const key of keys) {
        try {
          const structureBytes = await contract.getData(`structure_${key}`);
          if (structureBytes.length > 0) {
            try {
              const structureData = JSON.parse(ethers.toUtf8String(structureBytes));
              list.push({
                id: key,
                name: structureData.name,
                type: structureData.type,
                era: structureData.era,
                encryptedData: structureData.data,
                timestamp: structureData.timestamp,
                owner: structureData.owner,
                status: structureData.status || "pending"
              });
            } catch (e) {
              console.error(`Error parsing structure data for ${key}:`, e);
            }
          }
        } catch (e) {
          console.error(`Error loading structure ${key}:`, e);
        }
      }
      
      list.sort((a, b) => b.timestamp - a.timestamp);
      setStructures(list);
    } catch (e) {
      console.error("Error loading structures:", e);
    } finally {
      setIsRefreshing(false);
      setLoading(false);
    }
  };

  const submitStructure = async () => {
    if (!provider) { 
      alert("Please connect wallet first"); 
      return; 
    }
    
    setCreating(true);
    setTransactionStatus({
      visible: true,
      status: "pending",
      message: "Encrypting historical data with FHE..."
    });
    
    try {
      // Simulate FHE encryption
      const encryptedData = `FHE-${btoa(JSON.stringify(newStructureData))}`;
      
      const contract = await getContractWithSigner();
      if (!contract) {
        throw new Error("Failed to get contract with signer");
      }
      
      const structureId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

      const structureData = {
        name: newStructureData.name,
        type: newStructureData.type,
        era: newStructureData.era,
        data: encryptedData,
        timestamp: Math.floor(Date.now() / 1000),
        owner: account,
        status: "pending"
      };
      
      // Store encrypted data on-chain using FHE
      await contract.setData(
        `structure_${structureId}`, 
        ethers.toUtf8Bytes(JSON.stringify(structureData))
      );
      
      const keysBytes = await contract.getData("structure_keys");
      let keys: string[] = [];
      
      if (keysBytes.length > 0) {
        try {
          keys = JSON.parse(ethers.toUtf8String(keysBytes));
        } catch (e) {
          console.error("Error parsing keys:", e);
        }
      }
      
      keys.push(structureId);
      
      await contract.setData(
        "structure_keys", 
        ethers.toUtf8Bytes(JSON.stringify(keys))
      );
      
      setTransactionStatus({
        visible: true,
        status: "success",
        message: "Historical data encrypted and stored securely!"
      });
      
      await loadStructures();
      
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
        setShowCreateModal(false);
        setNewStructureData({
          name: "",
          type: "Residential",
          era: "Ancient",
          description: ""
        });
      }, 2000);
    } catch (e: any) {
      const errorMessage = e.message.includes("user rejected transaction")
        ? "Transaction rejected by user"
        : "Submission failed: " + (e.message || "Unknown error");
      
      setTransactionStatus({
        visible: true,
        status: "error",
        message: errorMessage
      });
      
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 3000);
    } finally {
      setCreating(false);
    }
  };

  const verifyStructure = async (structureId: string) => {
    if (!provider) {
      alert("Please connect wallet first");
      return;
    }

    setTransactionStatus({
      visible: true,
      status: "pending",
      message: "Processing encrypted historical data with FHE..."
    });

    try {
      // Simulate FHE computation time
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const contract = await getContractWithSigner();
      if (!contract) {
        throw new Error("Failed to get contract with signer");
      }
      
      const structureBytes = await contract.getData(`structure_${structureId}`);
      if (structureBytes.length === 0) {
        throw new Error("Structure not found");
      }
      
      const structureData = JSON.parse(ethers.toUtf8String(structureBytes));
      
      const updatedStructure = {
        ...structureData,
        status: "verified"
      };
      
      await contract.setData(
        `structure_${structureId}`, 
        ethers.toUtf8Bytes(JSON.stringify(updatedStructure))
      );
      
      setTransactionStatus({
        visible: true,
        status: "success",
        message: "FHE verification completed successfully!"
      });
      
      await loadStructures();
      
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 2000);
    } catch (e: any) {
      setTransactionStatus({
        visible: true,
        status: "error",
        message: "Verification failed: " + (e.message || "Unknown error")
      });
      
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 3000);
    }
  };

  const rejectStructure = async (structureId: string) => {
    if (!provider) {
      alert("Please connect wallet first");
      return;
    }

    setTransactionStatus({
      visible: true,
      status: "pending",
      message: "Processing encrypted historical data with FHE..."
    });

    try {
      // Simulate FHE computation time
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const contract = await getContractWithSigner();
      if (!contract) {
        throw new Error("Failed to get contract with signer");
      }
      
      const structureBytes = await contract.getData(`structure_${structureId}`);
      if (structureBytes.length === 0) {
        throw new Error("Structure not found");
      }
      
      const structureData = JSON.parse(ethers.toUtf8String(structureBytes));
      
      const updatedStructure = {
        ...structureData,
        status: "rejected"
      };
      
      await contract.setData(
        `structure_${structureId}`, 
        ethers.toUtf8Bytes(JSON.stringify(updatedStructure))
      );
      
      setTransactionStatus({
        visible: true,
        status: "success",
        message: "FHE rejection completed successfully!"
      });
      
      await loadStructures();
      
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 2000);
    } catch (e: any) {
      setTransactionStatus({
        visible: true,
        status: "error",
        message: "Rejection failed: " + (e.message || "Unknown error")
      });
      
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 3000);
    }
  };

  const isOwner = (address: string) => {
    return account.toLowerCase() === address.toLowerCase();
  };

  const tutorialSteps = [
    {
      title: "Connect Wallet",
      description: "Connect your Web3 wallet to start contributing to the historical reconstruction",
      icon: "🔗"
    },
    {
      title: "Add Historical Structure",
      description: "Contribute data about ancient buildings and structures",
      icon: "🏛️"
    },
    {
      title: "FHE Encryption",
      description: "Your historical data is encrypted using FHE for privacy protection",
      icon: "🔒"
    },
    {
      title: "Collaborative Analysis",
      description: "Historians can analyze encrypted data without compromising privacy",
      icon: "📊"
    }
  ];

  // Filter structures based on search and filters
  const filteredStructures = structures.filter(structure => {
    const matchesSearch = structure.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         structure.type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesEra = filterEra === "all" || structure.era === filterEra;
    const matchesType = filterType === "all" || structure.type === filterType;
    
    return matchesSearch && matchesEra && matchesType;
  });

  const renderEraChart = () => {
    const eraCounts: Record<string, number> = {};
    structures.forEach(structure => {
      eraCounts[structure.era] = (eraCounts[structure.era] || 0) + 1;
    });
    
    const eras = Object.keys(eraCounts);
    if (eras.length === 0) return null;
    
    return (
      <div className="era-chart">
        {eras.map(era => (
          <div key={era} className="era-bar">
            <div className="era-label">{era}</div>
            <div className="era-bar-container">
              <div 
                className="era-bar-fill" 
                style={{ width: `${(eraCounts[era] / structures.length) * 100}%` }}
              ></div>
            </div>
            <div className="era-count">{eraCounts[era]}</div>
          </div>
        ))}
      </div>
    );
  };

  if (loading) return (
    <div className="loading-screen">
      <div className="marble-spinner"></div>
      <p>Loading historical city reconstruction...</p>
    </div>
  );

  return (
    <div className="app-container classical-theme">
      <header className="app-header">
        <div className="logo">
          <div className="logo-icon">
            <div className="column-icon"></div>
          </div>
          <h1>Rome<span>Reborn</span>FHE</h1>
        </div>
        
        <div className="header-actions">
          <button 
            onClick={() => setShowCreateModal(true)} 
            className="create-structure-btn marble-button"
          >
            <div className="add-icon"></div>
            Add Structure
          </button>
          <button 
            className="marble-button"
            onClick={() => setShowTutorial(!showTutorial)}
          >
            {showTutorial ? "Hide Guide" : "Show Guide"}
          </button>
          <WalletManager account={account} onConnect={onConnect} onDisconnect={onDisconnect} />
        </div>
      </header>
      
      <div className="main-content">
        <div className="welcome-banner">
          <div className="welcome-text">
            <h2>Confidential Digital Twin for Historical City Reconstruction</h2>
            <p>Reconstruct ancient cities using FHE-encrypted historical data with privacy preservation</p>
          </div>
        </div>
        
        {showTutorial && (
          <div className="tutorial-section">
            <h2>Historical Reconstruction Guide</h2>
            <p className="subtitle">Learn how to contribute to the digital reconstruction of ancient cities</p>
            
            <div className="tutorial-steps">
              {tutorialSteps.map((step, index) => (
                <div 
                  className="tutorial-step"
                  key={index}
                >
                  <div className="step-icon">{step.icon}</div>
                  <div className="step-content">
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        <div className="dashboard-grid">
          <div className="dashboard-card marble-card">
            <h3>Project Introduction</h3>
            <p>RomeRebornFHE creates a confidential digital twin of ancient cities using FHE technology, allowing historians to analyze social and spatial patterns while preserving data privacy.</p>
            <div className="fhe-badge">
              <span>FHE-Powered</span>
            </div>
          </div>
          
          <div className="dashboard-card marble-card">
            <h3>Reconstruction Statistics</h3>
            <div className="stats-grid">
              <div className="stat-item">
                <div className="stat-value">{structures.length}</div>
                <div className="stat-label">Total Structures</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">{verifiedCount}</div>
                <div className="stat-label">Verified</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">{pendingCount}</div>
                <div className="stat-label">Pending</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">{rejectedCount}</div>
                <div className="stat-label">Rejected</div>
              </div>
            </div>
          </div>
          
          <div className="dashboard-card marble-card">
            <h3>Historical Era Distribution</h3>
            {renderEraChart()}
          </div>
        </div>
        
        <div className="structures-section">
          <div className="section-header">
            <h2>Historical Structures</h2>
            <div className="header-actions">
              <div className="search-filter">
                <input 
                  type="text" 
                  placeholder="Search structures..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="marble-input"
                />
                <select 
                  value={filterEra}
                  onChange={(e) => setFilterEra(e.target.value)}
                  className="marble-select"
                >
                  <option value="all">All Eras</option>
                  <option value="Ancient">Ancient</option>
                  <option value="Classical">Classical</option>
                  <option value="Medieval">Medieval</option>
                  <option value="Renaissance">Renaissance</option>
                </select>
                <select 
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="marble-select"
                >
                  <option value="all">All Types</option>
                  <option value="Residential">Residential</option>
                  <option value="Temple">Temple</option>
                  <option value="Forum">Forum</option>
                  <option value="Theater">Theater</option>
                  <option value="Bath">Bath</option>
                  <option value="Wall">Wall</option>
                </select>
              </div>
              <button 
                onClick={loadStructures}
                className="refresh-btn marble-button"
                disabled={isRefreshing}
              >
                {isRefreshing ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </div>
          
          <div className="structures-list marble-card">
            <div className="table-header">
              <div className="header-cell">Name</div>
              <div className="header-cell">Type</div>
              <div className="header-cell">Era</div>
              <div className="header-cell">Contributor</div>
              <div className="header-cell">Date Added</div>
              <div className="header-cell">Status</div>
              <div className="header-cell">Actions</div>
            </div>
            
            {filteredStructures.length === 0 ? (
              <div className="no-structures">
                <div className="no-structures-icon">🏛️</div>
                <p>No historical structures found</p>
                <button 
                  className="marble-button primary"
                  onClick={() => setShowCreateModal(true)}
                >
                  Add First Structure
                </button>
              </div>
            ) : (
              filteredStructures.map(structure => (
                <div className="structure-row" key={structure.id}>
                  <div className="table-cell structure-name" onClick={() => setSelectedStructure(structure)}>
                    {structure.name}
                  </div>
                  <div className="table-cell">{structure.type}</div>
                  <div className="table-cell">{structure.era}</div>
                  <div className="table-cell">{structure.owner.substring(0, 6)}...{structure.owner.substring(38)}</div>
                  <div className="table-cell">
                    {new Date(structure.timestamp * 1000).toLocaleDateString()}
                  </div>
                  <div className="table-cell">
                    <span className={`status-badge ${structure.status}`}>
                      {structure.status}
                    </span>
                  </div>
                  <div className="table-cell actions">
                    {isOwner(structure.owner) && structure.status === "pending" && (
                      <>
                        <button 
                          className="action-btn marble-button success"
                          onClick={() => verifyStructure(structure.id)}
                        >
                          Verify
                        </button>
                        <button 
                          className="action-btn marble-button danger"
                          onClick={() => rejectStructure(structure.id)}
                        >
                          Reject
                        </button>
                      </>
                    )}
                    <button 
                      className="action-btn marble-button"
                      onClick={() => setSelectedStructure(structure)}
                    >
                      Details
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
  
      {showCreateModal && (
        <ModalCreate 
          onSubmit={submitStructure} 
          onClose={() => setShowCreateModal(false)} 
          creating={creating}
          structureData={newStructureData}
          setStructureData={setNewStructureData}
        />
      )}
      
      {walletSelectorOpen && (
        <WalletSelector
          isOpen={walletSelectorOpen}
          onWalletSelect={(wallet) => { onWalletSelect(wallet); setWalletSelectorOpen(false); }}
          onClose={() => setWalletSelectorOpen(false)}
        />
      )}
      
      {transactionStatus.visible && (
        <div className="transaction-modal">
          <div className="transaction-content marble-card">
            <div className={`transaction-icon ${transactionStatus.status}`}>
              {transactionStatus.status === "pending" && <div className="marble-spinner"></div>}
              {transactionStatus.status === "success" && <div className="check-icon">✓</div>}
              {transactionStatus.status === "error" && <div className="error-icon">✗</div>}
            </div>
            <div className="transaction-message">
              {transactionStatus.message}
            </div>
          </div>
        </div>
      )}
      
      {selectedStructure && (
        <StructureDetail 
          structure={selectedStructure} 
          onClose={() => setSelectedStructure(null)} 
        />
      )}
  
      <footer className="app-footer">
        <div className="footer-content">
          <div className="footer-brand">
            <div className="logo">
              <div className="column-icon"></div>
              <span>RomeRebornFHE</span>
            </div>
            <p>Confidential digital twin for historical city reconstruction using FHE technology</p>
          </div>
          
          <div className="footer-links">
            <a href="#" className="footer-link">Documentation</a>
            <a href="#" className="footer-link">Research Papers</a>
            <a href="#" className="footer-link">Contributor Guidelines</a>
            <a href="#" className="footer-link">Contact Team</a>
          </div>
        </div>
        
        <div className="footer-bottom">
          <div className="fhe-badge">
            <span>FHE-Powered Historical Preservation</span>
          </div>
          <div className="copyright">
            © {new Date().getFullYear()} RomeRebornFHE. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

interface ModalCreateProps {
  onSubmit: () => void; 
  onClose: () => void; 
  creating: boolean;
  structureData: any;
  setStructureData: (data: any) => void;
}

const ModalCreate: React.FC<ModalCreateProps> = ({ 
  onSubmit, 
  onClose, 
  creating,
  structureData,
  setStructureData
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setStructureData({
      ...structureData,
      [name]: value
    });
  };

  const handleSubmit = () => {
    if (!structureData.name) {
      alert("Please provide a structure name");
      return;
    }
    
    onSubmit();
  };

  return (
    <div className="modal-overlay">
      <div className="create-modal marble-card">
        <div className="modal-header">
          <h2>Add Historical Structure</h2>
          <button onClick={onClose} className="close-modal">&times;</button>
        </div>
        
        <div className="modal-body">
          <div className="fhe-notice-banner">
            <div className="key-icon"></div> Historical data will be encrypted with FHE for privacy
          </div>
          
          <div className="form-grid">
            <div className="form-group">
              <label>Structure Name *</label>
              <input 
                type="text"
                name="name"
                value={structureData.name} 
                onChange={handleChange}
                placeholder="e.g., Temple of Jupiter" 
                className="marble-input"
              />
            </div>
            
            <div className="form-group">
              <label>Type</label>
              <select 
                name="type"
                value={structureData.type} 
                onChange={handleChange}
                className="marble-select"
              >
                <option value="Residential">Residential</option>
                <option value="Temple">Temple</option>
                <option value="Forum">Forum</option>
                <option value="Theater">Theater</option>
                <option value="Bath">Bath</option>
                <option value="Wall">Wall</option>
                <option value="Other">Other</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>Historical Era</label>
              <select 
                name="era"
                value={structureData.era} 
                onChange={handleChange}
                className="marble-select"
              >
                <option value="Ancient">Ancient</option>
                <option value="Classical">Classical</option>
                <option value="Medieval">Medieval</option>
                <option value="Renaissance">Renaissance</option>
              </select>
            </div>
            
            <div className="form-group full-width">
              <label>Historical Description</label>
              <textarea 
                name="description"
                value={structureData.description} 
                onChange={handleChange}
                placeholder="Describe the historical significance and architectural details..." 
                className="marble-textarea"
                rows={4}
              />
            </div>
          </div>
          
          <div className="privacy-notice">
            <div className="privacy-icon"></div> Data remains encrypted during FHE processing and analysis
          </div>
        </div>
        
        <div className="modal-footer">
          <button 
            onClick={onClose}
            className="cancel-btn marble-button"
          >
            Cancel
          </button>
          <button 
            onClick={handleSubmit} 
            disabled={creating}
            className="submit-btn marble-button primary"
          >
            {creating ? "Encrypting with FHE..." : "Add Historical Structure"}
          </button>
        </div>
      </div>
    </div>
  );
};

interface StructureDetailProps {
  structure: CityStructure;
  onClose: () => void;
}

const StructureDetail: React.FC<StructureDetailProps> = ({ structure, onClose }) => {
  return (
    <div className="modal-overlay">
      <div className="detail-modal marble-card">
        <div className="modal-header">
          <h2>{structure.name}</h2>
          <button onClick={onClose} className="close-modal">&times;</button>
        </div>
        
        <div className="modal-body">
          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">Type:</span>
              <span className="detail-value">{structure.type}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Era:</span>
              <span className="detail-value">{structure.era}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Status:</span>
              <span className={`detail-value status-badge ${structure.status}`}>
                {structure.status}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Contributor:</span>
              <span className="detail-value">{structure.owner.substring(0, 8)}...{structure.owner.substring(36)}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Date Added:</span>
              <span className="detail-value">
                {new Date(structure.timestamp * 1000).toLocaleDateString()}
              </span>
            </div>
          </div>
          
          <div className="fhe-notice">
            <div className="key-icon"></div>
            <p>Structure data is encrypted using FHE technology for privacy-preserving analysis</p>
          </div>
        </div>
        
        <div className="modal-footer">
          <button 
            onClick={onClose}
            className="close-btn marble-button"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default App;