import React, { useState, useEffect } from 'react';
import apiClient from '../lib/api-client';

const ConnectionTest: React.FC = () => {
  const [status, setStatus] = useState<string>('Testing connection...');
  const [backendResponse, setBackendResponse] = useState<any>(null);

  useEffect(() => {
    const testConnection = async () => {
      try {
        const response = await apiClient.get('/test/test-connection');
        setStatus('✅ Connected to backend successfully!');
        setBackendResponse(response.data);
        console.log('Backend connection successful:', response.data);
      } catch (error: any) {
        setStatus('❌ Connection failed');
        setBackendResponse(error.message);
        console.error('Connection error:', error);
      }
    };

    testConnection();
  }, []);

  return (
    <div className='p-4 bg-gray-100 rounded-lg shadow-md'>
      <h2 className='text-xl font-bold mb-2'>Connection Test</h2>
      <p className='mb-2'>{status}</p>
      {backendResponse && (
        <div className='mt-4 p-3 bg-white rounded border'>
          <pre className='text-sm overflow-auto'>
            {JSON.stringify(backendResponse, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};

export default ConnectionTest;
