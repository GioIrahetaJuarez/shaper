import React, { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Repeat } from 'lucide-react';

const GridCubeDesigner = () => {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [grid, setGrid] = useState([]);
  const [scaleGrid, setScaleGrid] = useState([]);
  
  const [cubeSize, setCubeSize] = useState(20);
  const [margin, setMargin] = useState(2);
  const [brushSize, setBrushSize] = useState(1);
  
  const [shape, setShape] = useState('square');
  const [shapeScale, setShapeScale] = useState(1);
  const [backgroundColor, setBackgroundColor] = useState('#64c896');
  const [shapeColor, setShapeColor] = useState('#1e1e1e');
  const [outlineColor, setOutlineColor] = useState('#000000');
  const [outlineWidth, setOutlineWidth] = useState(0);
  
  const [tool, setTool] = useState('erase');
  const [scaleAmount, setScaleAmount] = useState(0);
  const [brushSoftness, setBrushSoftness] = useState(0);

  const cols = Math.floor(800 / cubeSize);
  const rows = Math.floor(600 / cubeSize);

  useEffect(() => {
    setGrid(Array(rows).fill(null).map(() => Array(cols).fill(true)));
    setScaleGrid(Array(rows).fill(null).map(() => Array(cols).fill(1)));
  }, [cubeSize]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !grid.length) return;

    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    grid.forEach((row, i) => {
      row.forEach((cell, j) => {
        if (!cell) return;
        
        const centerX = j * cubeSize + cubeSize / 2;
        const centerY = i * cubeSize + cubeSize / 2;
        const cellScale = scaleGrid[i] && scaleGrid[i][j] !== undefined ? scaleGrid[i][j] : 1;
        const scaledSize = (cubeSize - margin * 2) * shapeScale * cellScale;
        
        ctx.fillStyle = shapeColor;
        
        if (shape === 'circle') {
          ctx.beginPath();
          ctx.arc(centerX, centerY, scaledSize / 2, 0, Math.PI * 2);
          ctx.fill();
          if (outlineWidth > 0) {
            ctx.strokeStyle = outlineColor;
            ctx.lineWidth = outlineWidth;
            ctx.stroke();
          }
        } else if (shape === 'triangle') {
          const height = scaledSize * Math.sqrt(3) / 2;
          ctx.beginPath();
          ctx.moveTo(centerX, centerY - height * 2/3);
          ctx.lineTo(centerX - scaledSize / 2, centerY + height / 3);
          ctx.lineTo(centerX + scaledSize / 2, centerY + height / 3);
          ctx.closePath();
          ctx.fill();
          if (outlineWidth > 0) {
            ctx.strokeStyle = outlineColor;
            ctx.lineWidth = outlineWidth;
            ctx.stroke();
          }
        } else {
          const x = centerX - scaledSize / 2;
          const y = centerY - scaledSize / 2;
          ctx.fillRect(x, y, scaledSize, scaledSize);
          if (outlineWidth > 0) {
            ctx.strokeStyle = outlineColor;
            ctx.lineWidth = outlineWidth;
            ctx.strokeRect(x, y, scaledSize, scaledSize);
          }
        }
      });
    });
  }, [grid, scaleGrid, cubeSize, margin, shape, shapeScale, backgroundColor, shapeColor, outlineColor, outlineWidth]);

  const modifyGrid = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const col = Math.floor((e.clientX - rect.left) / cubeSize);
    const row = Math.floor((e.clientY - rect.top) / cubeSize);
    
    if (row < 0 || row >= rows || col < 0 || col >= cols) return;
    
    const newGrid = grid.map(r => [...r]);
    const newScaleGrid = scaleGrid.map(r => [...r]);
    const radius = brushSize / 2;
    
    for (let i = -Math.floor(radius * 2); i <= Math.floor(radius * 2); i++) {
      for (let j = -Math.floor(radius * 2); j <= Math.floor(radius * 2); j++) {
        const dist = Math.sqrt(i * i + j * j);
        if (dist <= radius) {
          const r = row + i;
          const c = col + j;
          if (r >= 0 && r < rows && c >= 0 && c < cols) {
            if (tool === 'erase') {
              newGrid[r][c] = false;
              newScaleGrid[r][c] = 1;
            } else if (tool === 'fill') {
              newGrid[r][c] = true;
            } else if (tool === 'scale') {
              const falloff = brushSoftness > 0 ? (1 - (dist / radius)) * brushSoftness : 1;
              const currentScale = scaleGrid[r] && scaleGrid[r][c] !== undefined ? scaleGrid[r][c] : 1;
              const scaleChange = (scaleAmount) * 0.2 * falloff;
              newScaleGrid[r][c] = Math.max(0.1, Math.min(2, currentScale + scaleChange));
            }
          }
        }
      }
    }
    
    setGrid(newGrid);
    setScaleGrid(newScaleGrid);
  };

  const resetGrid = () => {
    setGrid(Array(rows).fill(null).map(() => Array(cols).fill(true)));
    setScaleGrid(Array(rows).fill(null).map(() => Array(cols).fill(1)));
  };

  const invertGrid = () => {
    const newGrid = grid.map((row, i) => 
      row.map((cell, j) => {
        if (!cell && scaleGrid[i][j] === 1) {
          return true;
        } else if (!cell && scaleGrid[i][j] !== 1) {
          return true;
        } else {
          return false;
        }
      })
    );
    const newScaleGrid = scaleGrid.map((row, i) => 
      row.map((scale, j) => {
        if (!grid[i][j] && scale === 1) {
          return 1;
        } else {
          return 2 - scale;
        }
      })
    );
    setGrid(newGrid);
    setScaleGrid(newScaleGrid);
  };

  const downloadSVG = (includeBackground = false) => {
    let svgContent = `<svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">`;
    
    if (includeBackground) {
      svgContent += `<rect width="800" height="600" fill="${backgroundColor}"/>`;
    }
    
    grid.forEach((row, i) => {
      row.forEach((cell, j) => {
        if (!cell) return;
        
        const centerX = j * cubeSize + cubeSize / 2;
        const centerY = i * cubeSize + cubeSize / 2;
        const cellScale = scaleGrid[i] && scaleGrid[i][j] !== undefined ? scaleGrid[i][j] : 1;
        const scaledSize = (cubeSize - margin * 2) * shapeScale * cellScale;
        
        const fillAttr = `fill="${shapeColor}"`;
        const strokeAttr = outlineWidth > 0 ? `stroke="${outlineColor}" stroke-width="${outlineWidth}"` : '';
        
        if (shape === 'circle') {
          svgContent += `<circle cx="${centerX}" cy="${centerY}" r="${scaledSize / 2}" ${fillAttr} ${strokeAttr}/>`;
        } else if (shape === 'triangle') {
          const height = scaledSize * Math.sqrt(3) / 2;
          const x1 = centerX;
          const y1 = centerY - height * 2/3;
          const x2 = centerX - scaledSize / 2;
          const y2 = centerY + height / 3;
          const x3 = centerX + scaledSize / 2;
          const y3 = centerY + height / 3;
          svgContent += `<polygon points="${x1},${y1} ${x2},${y2} ${x3},${y3}" ${fillAttr} ${strokeAttr}/>`;
        } else {
          const x = centerX - scaledSize / 2;
          const y = centerY - scaledSize / 2;
          svgContent += `<rect x="${x}" y="${y}" width="${scaledSize}" height="${scaledSize}" ${fillAttr} ${strokeAttr}/>`;
        }
      });
    });
    
    svgContent += `</svg>`;
    
    const blob = new Blob([svgContent], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = includeBackground ? 'grid-design-with-bg.svg' : 'grid-design.svg';
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadImage = (includeBackground = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const ctx = tempCanvas.getContext('2d');
    
    if (includeBackground) {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    
    grid.forEach((row, i) => {
      row.forEach((cell, j) => {
        if (!cell) return;
        
        const centerX = j * cubeSize + cubeSize / 2;
        const centerY = i * cubeSize + cubeSize / 2;
        const cellScale = scaleGrid[i] && scaleGrid[i][j] !== undefined ? scaleGrid[i][j] : 1;
        const scaledSize = (cubeSize - margin * 2) * shapeScale * cellScale;
        
        ctx.fillStyle = shapeColor;
        
        if (shape === 'circle') {
          ctx.beginPath();
          ctx.arc(centerX, centerY, scaledSize / 2, 0, Math.PI * 2);
          ctx.fill();
          if (outlineWidth > 0) {
            ctx.strokeStyle = outlineColor;
            ctx.lineWidth = outlineWidth;
            ctx.stroke();
          }
        } else if (shape === 'triangle') {
          const height = scaledSize * Math.sqrt(3) / 2;
          ctx.beginPath();
          ctx.moveTo(centerX, centerY - height * 2/3);
          ctx.lineTo(centerX - scaledSize / 2, centerY + height / 3);
          ctx.lineTo(centerX + scaledSize / 2, centerY + height / 3);
          ctx.closePath();
          ctx.fill();
          if (outlineWidth > 0) {
            ctx.strokeStyle = outlineColor;
            ctx.lineWidth = outlineWidth;
            ctx.stroke();
          }
        } else {
          const x = centerX - scaledSize / 2;
          const y = centerY - scaledSize / 2;
          ctx.fillRect(x, y, scaledSize, scaledSize);
          if (outlineWidth > 0) {
            ctx.strokeStyle = outlineColor;
            ctx.lineWidth = outlineWidth;
            ctx.strokeRect(x, y, scaledSize, scaledSize);
          }
        }
      });
    });
    
    tempCanvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = includeBackground ? 'grid-design-with-bg.png' : 'grid-design.png';
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    });
  };

  return (
    <div className="flex flex-col items-center gap-4 p-6 bg-gray-100 min-h-screen">
      <h1 className="text-3xl font-bold text-gray-800">Grid Shape Designer</h1>
      
      <div className="bg-white p-4 rounded-lg shadow-md w-full max-w-4xl">
        <div className="flex flex-wrap gap-4 mb-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Grid Density:</label>
            <input type="range" min="10" max="50" value={cubeSize} 
              onChange={(e) => setCubeSize(Number(e.target.value))} className="w-32" />
            <span className="text-sm text-gray-600">{cols}x{rows}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Spacing:</label>
            <input type="range" min="0" max="10" value={margin}
              onChange={(e) => setMargin(Number(e.target.value))} className="w-32" />
            <span className="text-sm text-gray-600">{margin}px</span>
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Tool:</label>
            <select value={tool} onChange={(e) => setTool(e.target.value)}
              className="px-3 py-1 border border-gray-300 rounded">
              <option value="erase">Erase</option>
              <option value="fill">Fill</option>
              <option value="scale">Scale Brush</option>
            </select>
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Brush Size:</label>
            <input type="range" min="1" max="10" value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))} className="w-32" />
            <span className="text-sm text-gray-600">{brushSize}</span>
          </div>
          
          {tool === 'scale' && (
            <>
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-700">Scale Direction:</label>
                <input type="range" min="-1" max="1" step="0.1" value={scaleAmount}
                  onChange={(e) => setScaleAmount(Number(e.target.value))} className="w-32" />
                <span className="text-sm text-gray-600">
                  {scaleAmount < 0 ? 'Shrink' : scaleAmount > 0 ? 'Grow' : 'None'}
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-700">Softness:</label>
                <input type="range" min="0" max="1" step="0.1" value={brushSoftness}
                  onChange={(e) => setBrushSoftness(Number(e.target.value))} className="w-32" />
                <span className="text-sm text-gray-600">{Math.round(brushSoftness * 100)}%</span>
              </div>
            </>
          )}
          
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Shape:</label>
            <select value={shape} onChange={(e) => setShape(e.target.value)}
              className="px-3 py-1 border border-gray-300 rounded">
              <option value="square">Square</option>
              <option value="circle">Circle</option>
              <option value="triangle">Triangle</option>
            </select>
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Base Size:</label>
            <input type="range" min="0.5" max="2" step="0.1" value={shapeScale}
              onChange={(e) => setShapeScale(Number(e.target.value))} className="w-32" />
            <span className="text-sm text-gray-600">{shapeScale.toFixed(1)}x</span>
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Background:</label>
            <input type="color" value={backgroundColor}
              onChange={(e) => setBackgroundColor(e.target.value)} className="w-12 h-8 cursor-pointer" />
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Shape Color:</label>
            <input type="color" value={shapeColor}
              onChange={(e) => setShapeColor(e.target.value)} className="w-12 h-8 cursor-pointer" />
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Outline:</label>
            <input type="color" value={outlineColor}
              onChange={(e) => setOutlineColor(e.target.value)} className="w-12 h-8 cursor-pointer" />
            <input type="range" min="0" max="5" value={outlineWidth}
              onChange={(e) => setOutlineWidth(Number(e.target.value))} className="w-20" />
            <span className="text-sm text-gray-600">{outlineWidth}px</span>
          </div>
          
          <button onClick={invertGrid}
            className="flex items-center gap-2 px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 transition">
            <Repeat size={16} /> Invert
          </button>
          
          <button onClick={resetGrid}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition">
            <RotateCcw size={16} /> Reset
          </button>
          
          <button onClick={() => downloadImage(false)}
            className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition">
            <Download size={16} /> PNG (No BG)
          </button>
          
          <button onClick={() => downloadImage(true)}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition">
            <Download size={16} /> PNG (With BG)
          </button>
          
          <button onClick={() => downloadSVG(false)}
            className="flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded hover:bg-teal-600 transition">
            <Download size={16} /> SVG (No BG)
          </button>
          
          <button onClick={() => downloadSVG(true)}
            className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded hover:bg-teal-700 transition">
            <Download size={16} /> SVG (With BG)
          </button>
        </div>
        
        <div className="flex justify-center bg-gray-50 p-4 rounded">
          <canvas ref={canvasRef} width={800} height={600}
            className="border-2 border-gray-300 rounded cursor-crosshair"
            onMouseDown={(e) => { setIsDrawing(true); modifyGrid(e); }}
            onMouseMove={(e) => isDrawing && modifyGrid(e)}
            onMouseUp={() => setIsDrawing(false)}
            onMouseLeave={() => setIsDrawing(false)} />
        </div>
        
        <p className="text-sm text-gray-600 mt-4 text-center">
          {tool === 'scale' 
            ? 'Paint to gradually grow or shrink shapes - higher softness creates smoother transitions'
            : 'Click and drag to ' + (tool === 'erase' ? 'remove' : 'add') + ' shapes'}
        </p>
      </div>
    </div>
  );
};

export default GridCubeDesigner;