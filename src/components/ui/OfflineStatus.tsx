// 🚀 AI FITNESS OFFLINE STATUS COMPONENT
// Visual indicator and manager for offline capabilities

import React, { useState, useEffect } from 'react';
import { 
  Wifi, 
  WifiOff, 
  Download, 
  Upload, 
  HardDrive, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  RefreshCw,
  Trash2,
  Info
} from 'lucide-react';
import useOffline from '../../hooks/useOffline';

const OfflineStatus = ({ compact = false, showDetails = false }) => {
  const {
    isOnline,
    pendingActions,
    cacheStats,
    lastSyncTime,
    syncInProgress,
    forceSync,
    clearOfflineData,
    updateCacheStats
  } = useOffline();

  const [showFullDetails, setShowFullDetails] = useState(showDetails);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Update cache stats periodically
  useEffect(() => {
    const interval = setInterval(() => {
      updateCacheStats();
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [updateCacheStats]);

  // Format last sync time
  const formatLastSync = (time: Date | null): string => {
    if (!time) return 'Never';
    
    const now = new Date();
    const diff = now.getTime() - time.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  // Format cache size estimation
  const formatCacheSize = (stats: any): string => {
    if (!stats) return '0 KB';
    
    const totalItems = stats.exercises + stats.workouts + stats.logs;
    const estimatedKB = totalItems * 2; // Rough estimation: 2KB per item
    
    if (estimatedKB < 1024) return `${estimatedKB} KB`;
    return `${(estimatedKB / 1024).toFixed(1)} MB`;
  };

  // Handle clear offline data
  const handleClearData = async () => {
    try {
      await clearOfflineData();
      setShowClearConfirm(false);
    } catch (error) {
      console.error('Failed to clear offline data:', error);
    }
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        {/* Connection Status Icon */}
        <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
          isOnline 
            ? 'bg-green-100 text-green-800' 
            : 'bg-red-100 text-red-800'
        }`}>
          {isOnline ? (
            <Wifi className="w-3 h-3" />
          ) : (
            <WifiOff className="w-3 h-3" />
          )}
          <span>{isOnline ? 'Online' : 'Offline'}</span>
        </div>

        {/* Pending Actions Badge */}
        {pendingActions > 0 && (
          <div className="flex items-center gap-1 px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
            <Upload className="w-3 h-3" />
            <span>{pendingActions}</span>
          </div>
        )}

        {/* Sync In Progress */}
        {syncInProgress && (
          <div className="flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
            <RefreshCw className="w-3 h-3 animate-spin" />
            <span>Syncing</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-full ${
            isOnline ? 'bg-green-100' : 'bg-red-100'
          }`}>
            {isOnline ? (
              <Wifi className={`w-5 h-5 ${isOnline ? 'text-green-600' : 'text-red-600'}`} />
            ) : (
              <WifiOff className={`w-5 h-5 ${isOnline ? 'text-green-600' : 'text-red-600'}`} />
            )}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">
              {isOnline ? 'Online' : 'Offline Mode'}
            </h3>
            <p className="text-sm text-gray-600">
              {isOnline 
                ? 'All features available'
                : 'Limited features available'
              }
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowFullDetails(!showFullDetails)}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <Info className="w-5 h-5" />
        </button>
      </div>

      {/* Status Grid */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        {/* Last Sync */}
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div>
            <p className="text-xs text-gray-600">Last Sync</p>
            <p className="text-sm font-medium text-gray-900">
              {formatLastSync(lastSyncTime)}
            </p>
          </div>
        </div>

        {/* Pending Actions */}
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${
            pendingActions > 0 ? 'bg-yellow-100' : 'bg-green-100'
          }`}>
            <Upload className={`w-4 h-4 ${
              pendingActions > 0 ? 'text-yellow-600' : 'text-green-600'
            }`} />
          </div>
          <div>
            <p className="text-xs text-gray-600">Pending</p>
            <p className="text-sm font-medium text-gray-900">
              {pendingActions} actions
            </p>
          </div>
        </div>
      </div>

      {/* Cache Information */}
      {cacheStats && (
        <div className="bg-gray-50 rounded-lg p-3 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <HardDrive className="w-4 h-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-900">Offline Cache</span>
          </div>
          
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-lg font-semibold text-gray-900">{cacheStats.exercises}</p>
              <p className="text-xs text-gray-600">Exercises</p>
            </div>
            <div>
              <p className="text-lg font-semibold text-gray-900">{cacheStats.workouts}</p>
              <p className="text-xs text-gray-600">Workouts</p>
            </div>
            <div>
              <p className="text-lg font-semibold text-gray-900">{cacheStats.pendingActions}</p>
              <p className="text-xs text-gray-600">Pending</p>
            </div>
          </div>
          
          <div className="text-center mt-2">
            <p className="text-xs text-gray-600">
              ~{formatCacheSize(cacheStats)} cached
            </p>
          </div>
        </div>
      )}

      {/* Sync Status Banner */}
      {syncInProgress && (
        <div className="flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
          <RefreshCw className="w-5 h-5 text-blue-600 animate-spin" />
          <div>
            <p className="text-sm font-medium text-blue-900">Syncing in progress...</p>
            <p className="text-xs text-blue-700">Uploading pending changes</p>
          </div>
        </div>
      )}

      {/* Offline Mode Info */}
      {!isOnline && (
        <div className="flex items-start gap-3 bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
          <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-yellow-900">You're working offline</p>
            <p className="text-xs text-yellow-700 mt-1">
              You can continue using cached workouts and exercises. 
              Changes will sync when you're back online.
            </p>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2">
        {isOnline && pendingActions > 0 && (
          <button
            onClick={forceSync}
            disabled={syncInProgress}
            className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${syncInProgress ? 'animate-spin' : ''}`} />
            Sync Now
          </button>
        )}
        
        <button
          onClick={() => setShowClearConfirm(true)}
          className="flex items-center gap-2 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-medium transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          Clear Cache
        </button>
      </div>

      {/* Detailed Information */}
      {showFullDetails && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <h4 className="font-medium text-gray-900 mb-3">Offline Capabilities</h4>
          
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-600" />
              <span className="text-gray-700">Browse cached exercises offline</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-600" />
              <span className="text-gray-700">Start and log workouts offline</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-600" />
              <span className="text-gray-700">Track exercise progress offline</span>
            </div>
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-yellow-600" />
              <span className="text-gray-700">AI features require internet connection</span>
            </div>
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-yellow-600" />
              <span className="text-gray-700">Social features require internet connection</span>
            </div>
          </div>
        </div>
      )}

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full">
            <h3 className="font-semibold text-gray-900 mb-2">Clear Offline Cache?</h3>
            <p className="text-sm text-gray-600 mb-4">
              This will remove all cached exercises, workouts, and offline logs. 
              Any unsynced changes will be lost.
            </p>
            
            <div className="flex gap-3">
              <button
                onClick={handleClearData}
                className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
              >
                Clear Cache
              </button>
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OfflineStatus;
