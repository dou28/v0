import { Input } from "./ui/input";

interface ExcelEditorProps {
  headers: string[];
  rows: string[][];
  onHeadersChange: (headers: string[]) => void;
  onRowsChange: (rows: string[][]) => void;
  isEditing: boolean;
}

export function ExcelEditor({ headers, rows, onHeadersChange, onRowsChange, isEditing }: ExcelEditorProps) {
  return (
    <div className="overflow-x-auto border rounded-lg">
      <table className="w-full">
        <thead>
          <tr className="bg-secondary">
            {headers.map((header, idx) => (
              <th key={idx} className="p-3 text-left border-r last:border-r-0">
                {isEditing ? (
                  <Input
                    value={header}
                    onChange={(e) => {
                      const newHeaders = [...headers];
                      newHeaders[idx] = e.target.value;
                      onHeadersChange(newHeaders);
                    }}
                    className="min-w-[100px]"
                  />
                ) : (
                  <span className="font-medium">{header}</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIdx) => (
            <tr key={rowIdx} className={rowIdx === rows.length - 1 ? "bg-primary/5 font-medium" : ""}>
              {row.map((cell, cellIdx) => (
                <td key={cellIdx} className="p-2 border-r border-t last:border-r-0">
                  {isEditing ? (
                    <Input
                      value={cell}
                      onChange={(e) => {
                        const newRows = [...rows];
                        newRows[rowIdx][cellIdx] = e.target.value;
                        onRowsChange(newRows);
                      }}
                      className="min-w-[100px]"
                    />
                  ) : (
                    <span>{cell}</span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
