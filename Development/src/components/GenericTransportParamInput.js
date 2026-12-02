import React, { useState } from 'react';
import { MenuItem, TextField } from '@mui/material';
import makeStyles from '@mui/styles/makeStyles';
import { useController } from 'react-hook-form';
import TransportParamInput from './TransportParamInput';
import { convertParam } from './paramValue';

const useStyles = makeStyles(theme => ({
    typeInput: {
        width: theme.spacing(14),
        marginLeft: theme.spacing(2),
    },
}));

const paramTypeChoices = ['string', 'integer', 'number', 'boolean'];

const ParamTypeInput = ({ id, value, onChange }) => {
    const classes = useStyles();
    return (
        <TextField
            id={id}
            select
            className={classes.typeInput}
            label="Type"
            variant="filled"
            margin="dense"
            value={value}
            onChange={event => onChange(event.target.value)}
        >
            {paramTypeChoices.map(choice => (
                <MenuItem key={choice} value={choice}>
                    {choice}
                </MenuItem>
            ))}
        </TextField>
    );
};

const initialKind = value => {
    if (typeof value === 'boolean') return 'boolean';
    if (typeof value === 'number') {
        return Number.isInteger(value) ? 'integer' : 'number';
    }
    return 'string';
};

// One parameter whose type is not known from the transport. auto and null
// are always available. The type starts from this leg's value.
const GenericTransportParamInput = ({ source, className, ...props }) => {
    const {
        field: { value, onChange },
    } = useController({ name: source });
    const [kind, setKind] = useState(() => initialKind(value));
    return (
        <div style={{ display: 'flex', alignItems: 'flex-start' }}>
            <TransportParamInput
                {...props}
                source={source}
                kind={kind}
                nullable
                auto
                className={className}
            />
            <ParamTypeInput
                id={`${source}-type`}
                value={kind}
                onChange={next => {
                    onChange(convertParam(value, next));
                    setKind(next);
                }}
            />
        </div>
    );
};

export default GenericTransportParamInput;
