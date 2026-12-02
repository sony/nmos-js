import React from 'react';
import { useRecordContext } from 'react-admin';
import get from 'lodash/get';
import { Typography } from '@mui/material';

const RateField = props => {
    const record = useRecordContext(props);
    const rate = get(record, props.source);
    if (!rate) {
        return <Typography variant="body2" />;
    }
    return (
        <Typography variant="body2">
            {rate.numerator} : {rate.denominator ? rate.denominator : 1}
        </Typography>
    );
};

export default RateField;
