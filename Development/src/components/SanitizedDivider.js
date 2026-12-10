import React from 'react';
import { Divider } from '@mui/material';
import sanitizeRestProps from './sanitizeRestProps';

// Passing react-admin props causes console spam
export const SanitizedDivider = ({ ...rest }) => (
    <Divider {...sanitizeRestProps(rest)} />
);

export default SanitizedDivider;
