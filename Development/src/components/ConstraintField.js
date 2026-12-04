import React from 'react';
import { useRecordContext } from 'react-admin';
import get from 'lodash/get';
import { Typography } from '@mui/material';

const renderConstraintValue = value => {
    return value.numerator
        ? `${value.numerator} : ${value.denominator ? value.denominator : 1}`
        : value;
};

const ConstraintField = props => {
    const record = useRecordContext(props);
    const constraint = get(record, props.source);
    const minConstraint = get(constraint, 'minimum');
    const maxConstraint = get(constraint, 'maximum');
    const enumConstraint = get(constraint, 'enum');
    return (
        <>
            {(minConstraint != null || maxConstraint != null) && (
                <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                    {minConstraint != null && (
                        <Typography variant="body2">
                            {renderConstraintValue(minConstraint)}
                        </Typography>
                    )}
                    <Typography variant="body2">&ndash;</Typography>
                    {maxConstraint != null && (
                        <Typography variant="body2">
                            {renderConstraintValue(maxConstraint)}
                        </Typography>
                    )}
                </div>
            )}
            {enumConstraint != null && (
                <Typography variant="body2">
                    {enumConstraint
                        .map(item => renderConstraintValue(item))
                        .join(', ')}
                </Typography>
            )}
        </>
    );
};

export default ConstraintField;
