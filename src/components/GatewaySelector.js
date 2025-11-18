import React from 'react';
import { FaNetworkWired } from 'react-icons/fa';
import '../styles/GatewaySelector.css';

/**
 * Componente para seleccionar el gateway IPFS
 */
const GatewaySelector = ({ gateways, selectedGateway, onGatewayChange }) => {
  return (
    <div className="gateway-selector">
      <label htmlFor="gateway-select" className="gateway-label">
        <FaNetworkWired className="gateway-icon" />
        <span>Gateway IPFS:</span>
      </label>
      <select
        id="gateway-select"
        value={selectedGateway}
        onChange={(e) => onGatewayChange(e.target.value)}
        className="gateway-select"
        aria-label="Seleccionar gateway IPFS"
      >
        {gateways.map((gateway, index) => (
          <option key={index} value={gateway.url}>
            {gateway.name}
          </option>
        ))}
      </select>
    </div>
  );
};

export default GatewaySelector;
