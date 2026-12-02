import React from 'react';
import get from 'lodash/get';
import { BooleanField, TextField, useRecordContext } from 'react-admin';

// A boolean is a small tick or cross. Any other value is text. null is blank.
const TransportParamField = props => {
    const record = useRecordContext(props);
    const value = get(record, props.source);
    if (typeof value === 'boolean') return <BooleanField {...props} />;
    return <TextField {...props} />;
};

export default TransportParamField;
