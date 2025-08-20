import React from 'react';
// This component is deprecated - please use NetworkStatusIndicator instead
import NetworkStatusIndicator from './NetworkStatusIndicator';

const OfflineIndicator: React.FC = () => {
  console.warn("OfflineIndicator is deprecated. Please use NetworkStatusIndicator instead.");
  return <NetworkStatusIndicator />;
};

export default OfflineIndicator;
