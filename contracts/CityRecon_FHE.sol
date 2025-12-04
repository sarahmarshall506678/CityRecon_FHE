// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { FHE, euint32, ebool } from "@fhevm/solidity/lib/FHE.sol";
import { SepoliaConfig } from "@fhevm/solidity/config/ZamaConfig.sol";

contract CityRecon_FHE is SepoliaConfig {
    struct EncryptedCityModel {
        euint32[] buildingData;      // Encrypted building attributes
        euint32[] populationData;    // Encrypted population distribution
        euint32[] spatialData;       // Encrypted spatial coordinates
    }
    
    struct AnalysisResult {
        string spatialPattern;
        string socialStructure;
        bool isRevealed;
    }

    uint256 public modelVersion;
    mapping(uint256 => EncryptedCityModel) public cityModels;
    mapping(uint256 => AnalysisResult) public analysisResults;
    
    event ModelUploaded(uint256 indexed version);
    event AnalysisRequested(uint256 indexed version);
    event AnalysisCompleted(uint256 indexed version);
    
    modifier onlyResearcher() {
        _;
    }
    
    function uploadEncryptedModel(
        euint32[] memory buildingData,
        euint32[] memory populationData,
        euint32[] memory spatialData
    ) public onlyResearcher {
        require(buildingData.length == spatialData.length/3, "Invalid spatial data");
        require(populationData.length == spatialData.length/3, "Invalid population data");
        
        modelVersion += 1;
        uint256 newVersion = modelVersion;
        
        cityModels[newVersion] = EncryptedCityModel({
            buildingData: buildingData,
            populationData: populationData,
            spatialData: spatialData
        });
        
        emit ModelUploaded(newVersion);
    }
    
    function requestSpatialAnalysis(uint256 version) public onlyResearcher {
        EncryptedCityModel storage model = cityModels[version];
        require(model.buildingData.length > 0, "Model not found");
        
        bytes32[] memory ciphertexts = new bytes32[](
            model.buildingData.length + 
            model.populationData.length + 
            model.spatialData.length
        );
        
        uint256 index = 0;
        for (uint i = 0; i < model.buildingData.length; i++) {
            ciphertexts[index++] = FHE.toBytes32(model.buildingData[i]);
        }
        for (uint i = 0; i < model.populationData.length; i++) {
            ciphertexts[index++] = FHE.toBytes32(model.populationData[i]);
        }
        for (uint i = 0; i < model.spatialData.length; i++) {
            ciphertexts[index++] = FHE.toBytes32(model.spatialData[i]);
        }
        
        uint256 reqId = FHE.requestDecryption(ciphertexts, this.processAnalysis.selector);
        
        emit AnalysisRequested(version);
    }
    
    function processAnalysis(
        uint256 requestId,
        bytes memory cleartexts,
        bytes memory proof
    ) public {
        FHE.checkSignatures(requestId, cleartexts, proof);
        
        (string memory spatial, string memory social) = abi.decode(cleartexts, (string, string));
        
        analysisResults[requestId] = AnalysisResult({
            spatialPattern: spatial,
            socialStructure: social,
            isRevealed: true
        });
        
        emit AnalysisCompleted(requestId);
    }
    
    function getAnalysisResult(uint256 version) public view returns (
        string memory spatialPattern,
        string memory socialStructure,
        bool isRevealed
    ) {
        AnalysisResult storage result = analysisResults[version];
        return (
            result.spatialPattern,
            result.socialStructure,
            result.isRevealed
        );
    }
    
    function calculatePopulationDensity(
        euint32[] memory population,
        euint32[] memory area
    ) public pure returns (euint32[] memory) {
        require(population.length == area.length, "Data length mismatch");
        
        euint32[] memory density = new euint32[](population.length);
        for (uint i = 0; i < population.length; i++) {
            density[i] = FHE.div(population[i], area[i]);
        }
        return density;
    }
    
    function identifyCentrality(
        euint32[] memory coordinates,
        euint32[] memory weights
    ) public pure returns (euint32) {
        require(coordinates.length % 3 == 0, "Invalid coordinates");
        require(coordinates.length/3 == weights.length, "Weight length mismatch");
        
        euint32 totalWeight = FHE.asEuint32(0);
        euint32 weightedX = FHE.asEuint32(0);
        euint32 weightedY = FHE.asEuint32(0);
        
        for (uint i = 0; i < weights.length; i++) {
            totalWeight = FHE.add(totalWeight, weights[i]);
            weightedX = FHE.add(
                weightedX,
                FHE.mul(coordinates[i*3], weights[i])
            );
            weightedY = FHE.add(
                weightedY,
                FHE.mul(coordinates[i*3+1], weights[i])
            );
        }
        
        euint32 centerX = FHE.div(weightedX, totalWeight);
        euint32 centerY = FHE.div(weightedY, totalWeight);
        
        return FHE.add(centerX, centerY); // Combined centrality score
    }
    
    function detectSpatialPatterns(
        euint32[] memory coordinates,
        euint32[] memory attributes
    ) public pure returns (euint32) {
        require(coordinates.length % 3 == 0, "Invalid coordinates");
        require(coordinates.length/3 == attributes.length, "Attribute length mismatch");
        
        euint32 patternScore = FHE.asEuint32(0);
        
        for (uint i = 0; i < attributes.length; i++) {
            for (uint j = i+1; j < attributes.length; j++) {
                euint32 distance = calculateDistance(
                    coordinates[i*3], coordinates[i*3+1],
                    coordinates[j*3], coordinates[j*3+1]
                );
                
                patternScore = FHE.add(
                    patternScore,
                    FHE.select(
                        FHE.and(
                            FHE.gt(attributes[i], attributes[j]),
                            FHE.lt(distance, FHE.asEuint32(100))
                        ),
                        FHE.asEuint32(1),
                        FHE.asEuint32(0)
                    )
                );
            }
        }
        
        return patternScore;
    }
    
    function calculateDistance(
        euint32 x1,
        euint32 y1,
        euint32 x2,
        euint32 y2
    ) private pure returns (euint32) {
        euint32 dx = FHE.sub(x1, x2);
        euint32 dy = FHE.sub(y1, y2);
        euint32 dxSquared = FHE.mul(dx, dx);
        euint32 dySquared = FHE.mul(dy, dy);
        
        return FHE.sqrt(FHE.add(dxSquared, dySquared));
    }
}