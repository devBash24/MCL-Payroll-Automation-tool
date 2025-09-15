import { usePayroll } from "../../context/payrollContext";
import type { IPayrollFile } from '../../types/types';



export const FileRow: React.FC<{ file: IPayrollFile }> = ({ file }) => {
    const { parseOne, removeFile } = usePayroll();
    
    const getStatusConfig = (status: IPayrollFile['status']) => {
      switch (status) {
        case 'queued':
          return {
            icon: '⏳',
            color: 'bg-gray-100 text-gray-700',
            text: 'Queued'
          };
        case 'processing':
          return {
            icon: '⚙️',
            color: 'bg-amber-100 text-amber-800',
            text: 'Processing'
          };
        case 'done':
          return {
            icon: '✅',
            color: 'bg-green-100 text-green-800',
            text: 'Completed'
          };
        case 'error':
          return {
            icon: '❌',
            color: 'bg-red-100 text-red-800',
            text: 'Error'
          };
        default:
          return {
            icon: '📄',
            color: 'bg-gray-100 text-gray-700',
            text: 'Unknown'
          };
      }
    };
  
    const statusConfig = getStatusConfig(file.status);
  
    return (
      <tr className="hover:bg-gray-50">
        {/* File Name */}
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="flex items-center">
            <div className="text-lg mr-3">{statusConfig.icon}</div>
            <div className="text-sm font-medium text-gray-900 truncate max-w-xs" title={file.name}>
              {file.name}
            </div>
          </div>
        </td>
  
        {/* Status */}
        <td className="px-6 py-4 whitespace-nowrap">
          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusConfig.color}`}>
            {statusConfig.text}
          </span>
        </td>
  
        {/* Progress */}
        <td className="px-6 py-4 whitespace-nowrap">
          {file.status === 'processing' ? (
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent mr-2"></div>
              <span className="text-sm text-gray-600">Processing...</span>
            </div>
          ) : file.status === 'done' ? (
            <div className="flex items-center">
              <div className="w-full bg-gray-200 rounded-full h-2 mr-2">
                <div className="bg-green-600 h-2 rounded-full w-full"></div>
              </div>
              <span className="text-sm text-green-600 font-medium">100%</span>
            </div>
          ) : file.status === 'error' ? (
            <div className="flex items-center">
              <div className="w-full bg-gray-200 rounded-full h-2 mr-2">
                <div className="bg-red-600 h-2 rounded-full w-full"></div>
              </div>
              <span className="text-sm text-red-600 font-medium">Failed</span>
            </div>
          ) : (
            <div className="flex items-center">
              <div className="w-full bg-gray-200 rounded-full h-2 mr-2">
                <div className="bg-gray-400 h-2 rounded-full w-0"></div>
              </div>
              <span className="text-sm text-gray-500">0%</span>
            </div>
          )}
        </td>
  
        {/* Rows */}
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
          {file.rows ? file.rows.length.toLocaleString() : '-'}
        </td>
  
        {/* Actions */}
        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
          <div className="flex items-center gap-2">
            {file.status === 'queued' && (
              <button
                onClick={() => parseOne(file.id)}
                className="text-blue-600 hover:text-blue-900 hover:underline"
              >
                Process
              </button>
            )}
            {file.status === 'error' && (
              <button
                onClick={() => parseOne(file.id)}
                className="text-orange-600 hover:text-orange-900 hover:underline"
              >
                Retry
              </button>
            )}
            <button
              onClick={() => removeFile(file.id)}
              className="text-red-600 hover:text-red-900 hover:underline"
            >
              Remove
            </button>
          </div>
        </td>
      </tr>
    );
  };
  