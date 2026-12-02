import React from 'react';
import { Typography } from '@mui/material';
import { useRecordContext } from 'react-admin';
import get from 'lodash/get';

const ItemArrayField = props => {
    const record = useRecordContext(props);
    return (
        <>
            {get(record, props.source, []).map((item, index) => (
                <Typography
                    variant="body2"
                    key={index}
                    className={props.className}
                >
                    {item}
                </Typography>
            ))}
        </>
    );
};

export default ItemArrayField;
