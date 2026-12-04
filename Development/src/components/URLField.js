import React from 'react';
import { Typography } from '@mui/material';
import { useRecordContext } from 'react-admin';
import get from 'lodash/get';

const URLField = props => {
    const record = useRecordContext(props);
    return (
        <a
            href={get(record, props.source)}
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecoration: 'none' }}
        >
            <Typography
                color="textPrimary"
                component="span"
                variant="body2"
                style={{ textDecoration: 'underline' }}
            >
                {get(record, props.source)}
            </Typography>
        </a>
    );
};

export default URLField;
