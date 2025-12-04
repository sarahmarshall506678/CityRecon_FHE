# CityRecon_FHE

A privacy-preserving digital twin platform for historical city reconstruction. Using full homomorphic encryption (FHE), historians and researchers can analyze social, spatial, and economic patterns of ancient cities without exposing sensitive reconstructed data. The platform allows secure, collaborative research while protecting digital cultural heritage.

## Project Background

Studying ancient cities faces multiple challenges:

- **Data Sensitivity:** High-fidelity reconstructions often contain proprietary or culturally sensitive information.  
- **Collaboration Barriers:** Sharing city models between research groups risks data leaks.  
- **Analytical Limitations:** Traditional methods require access to raw data, which may be restricted.  
- **Verification Difficulty:** Independent verification of analyses is often cumbersome or impossible without full data access.  

CityRecon_FHE addresses these issues with a cryptographically secure, decentralized workflow:

- Researchers can contribute encrypted 3D city models and historical datasets.  
- FHE allows complex computations on encrypted models, enabling spatial and social analyses without exposing raw data.  
- Collaborative studies become feasible without compromising confidentiality.  
- Immutable blockchain storage ensures data provenance and integrity.  

## Why FHE Matters

Full homomorphic encryption is key to the platform’s privacy and analytical capabilities:

- **Secure Analysis:** Researchers can compute metrics such as population density, trade networks, or building utilization directly on encrypted city models.  
- **Data Confidentiality:** No participant ever accesses another’s raw reconstruction data.  
- **Verifiable Results:** Outputs of encrypted computations can be verified by third parties without revealing underlying datasets.  
- **Cultural Heritage Protection:** Ensures digital representations of historical sites remain private and tamper-proof.  

FHE transforms the way historical city research can be conducted, balancing collaboration, privacy, and verifiability.

## Features

### Core Functionality

- **Encrypted Digital Twin Models:** High-fidelity 3D city reconstructions remain fully encrypted.  
- **Social & Spatial Analysis:** Compute population flows, infrastructure use, and social interaction patterns on encrypted data.  
- **Collaboration Without Exposure:** Multiple research teams can contribute and analyze shared city data securely.  
- **Immutable Provenance:** Blockchain logs all model submissions and computation results for auditability.  
- **Result Aggregation:** Combine results from multiple analyses without revealing individual contributions.  

### Privacy & Security

- **Client-Side Encryption:** Data is encrypted before leaving local devices.  
- **Anonymity by Design:** Individual contributors remain pseudonymous.  
- **Encrypted Computation:** FHE ensures analyses are performed without decrypting sensitive models.  
- **Tamper-Resistant Storage:** All digital twin data and analysis logs are stored immutably on-chain.  

### Analytical Tools

- **Spatial Metrics:** Measure distances, density, and accessibility without exposing model layouts.  
- **Social Simulation:** Model ancient interactions and economic networks on encrypted datasets.  
- **Scenario Testing:** Explore hypothetical city modifications securely.  
- **Aggregated Insights:** Generate statistics and visualizations from encrypted computations.  
- **Dashboard Interface:** Monitor model status, analysis results, and collaboration activity in real-time.  

## Architecture

### Smart Contracts

- **DigitalTwinRegistry:** Maintains metadata and encrypted city models securely.  
- **FHEComputationEngine:** Executes homomorphic operations on encrypted models.  
- **AuditModule:** Verifies the integrity of computations and contributions.  
- **CollaborationLedger:** Records participation and aggregated results for accountability.  

### Frontend Interface

- **React + TypeScript:** Interactive environment for managing models, analyses, and results.  
- **Encrypted Workflows:** Client-side encryption and homomorphic computation interfaces.  
- **Visualization Tools:** Render anonymized aggregated insights from encrypted city data.  
- **Real-Time Monitoring:** Track model submissions, computation tasks, and collaboration metrics.  
- **Privacy-Focused UX:** No personal identifiers or raw data exposed in the UI.  

## Technology Stack

### Blockchain & Contracts

- Solidity 0.8+ for smart contract logic  
- OpenZeppelin libraries for secure contract patterns  
- Hardhat framework for testing and simulation  
- On-chain storage for immutable tracking of model submissions and computations  

### Frontend

- React 18 + TypeScript for interactive dashboards  
- Tailwind CSS for responsive and clean design  
- Ethers.js / Web3.js for blockchain interaction  
- FHE libraries for client-side encrypted analysis  

## Usage Overview

- **Submit City Models:** Researchers encrypt 3D reconstructions and metadata.  
- **Assign Analysis Tasks:** Teams request computations on encrypted city models.  
- **Run Secure Computations:** FHE engine performs spatial, social, and economic analyses.  
- **Aggregate Results:** Combine multiple encrypted outputs to generate anonymized insights.  
- **Monitor Progress:** Dashboard tracks submissions, analysis tasks, and results in real-time.  

## Security Principles

- **End-to-End Encryption:** Models and computations remain encrypted at all stages.  
- **Immutable Records:** Blockchain ensures provenance and prevents tampering.  
- **Anonymity Enforcement:** Contributors remain pseudonymous, protecting intellectual and cultural property.  
- **Verifiable Computation:** FHE guarantees that results are correct without exposing sensitive data.  

## Roadmap

- **Phase 1:** Implement encrypted model submission and storage.  
- **Phase 2:** Integrate FHE computation engine for spatial and social analyses.  
- **Phase 3:** Develop collaboration and scenario-testing features for researchers.  
- **Phase 4:** Introduce anonymized aggregation dashboards.  
- **Phase 5:** Optimize FHE performance for large-scale city models.  
- **Phase 6:** Explore multi-city simulations and cross-institutional collaborations.  

## Benefits

- Enables secure, collaborative study of historical cities.  
- Protects sensitive cultural heritage data while allowing complex analyses.  
- Enhances reproducibility and auditability of research results.  
- Facilitates interdisciplinary collaboration without compromising privacy.  
- Supports advanced spatial and social simulations on encrypted datasets.  

## Conclusion

CityRecon_FHE pioneers privacy-preserving digital twin research for historical cities. By leveraging full homomorphic encryption and blockchain, it allows researchers to perform meaningful analyses while safeguarding sensitive data and cultural heritage. The platform bridges collaboration, innovation, and confidentiality in the digital humanities.  
