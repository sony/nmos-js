import React from 'react';
import { createSvgIcon } from '@mui/material';

const JsonIcon = createSvgIcon(
    <g>
        <style>{'.txt { font-size: 14px; font-family: monospace; }'}</style>
        <text x={0} y={15} className="txt">
            {'{\u2026}'}
        </text>
    </g>,
    'json'
);

export default JsonIcon;
