import React from 'react';
import {
    Divider,
    MenuItem,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useController } from 'react-hook-form';
import { useRecordContext } from 'react-admin';
import get from 'lodash/get';
import set from 'lodash/set';
import HintTypography from './HintTypography';
import { FRIENDLY_PARAMETERS, useJSONSetting } from '../settings';

const ACTIVATION_MODES = {
    activate_immediate: 'Immediate',
    activate_scheduled_relative: 'Scheduled Relative',
    activate_scheduled_absolute: 'Scheduled Absolute',
};

export const activationModeChoices = friendly =>
    Object.entries(ACTIVATION_MODES).map(([id, label]) => ({
        id,
        name: friendly ? label : id,
    }));

// a requested time is only sent with a scheduled activation
export const clearUnscheduledRequestedTime = data => {
    if (
        ![
            'activate_scheduled_relative',
            'activate_scheduled_absolute',
        ].includes(get(data, '$staged.activation.mode'))
    ) {
        set(data, '$staged.activation.requested_time', null);
    }
    return data;
};

// Null is blank. A known mode shows its friendly name or the enum value,
// with the other in the tooltip, following the Friendly Names setting.
export const ActivationModeField = props => {
    const record = useRecordContext(props);
    const [friendlyFirst] = useJSONSetting(FRIENDLY_PARAMETERS, false);
    const value = get(record, props.source);
    const label = ACTIVATION_MODES[value];
    if (!label) {
        return <Typography variant="body2">{value || ''}</Typography>;
    }
    const shown = friendlyFirst ? label : value;
    const other = friendlyFirst ? value : label;
    return (
        <Tooltip title={other} placement="right" arrow>
            <HintTypography variant="body2">{shown}</HintTypography>
        </Tooltip>
    );
};

export const ActivationModeInput = ({
    source,
    label,
    helperText,
    className,
}) => {
    const theme = useTheme();
    const [friendlyFirst] = useJSONSetting(FRIENDLY_PARAMETERS, false);
    // This menu always offers null, so the input is given JSON null.
    const {
        field: { value, onChange, onBlur },
    } = useController({ name: source });
    return (
        <TextField
            id={source}
            select
            className={className}
            style={{ width: theme.spacing(32) }}
            label={label}
            variant="filled"
            margin="dense"
            value={value == null ? '' : value}
            // A select shows nothing for "" unless displayEmpty, so the null row
            // would not appear in the closed field. The label then stays up.
            SelectProps={{ displayEmpty: true }}
            InputLabelProps={{ shrink: true }}
            helperText={
                typeof helperText === 'string' && helperText !== ''
                    ? helperText
                    : undefined
            }
            onChange={event =>
                onChange(event.target.value === '' ? null : event.target.value)
            }
            onBlur={onBlur}
        >
            {activationModeChoices(friendlyFirst).map(mode => (
                <MenuItem key={mode.id} value={mode.id}>
                    {mode.name}
                </MenuItem>
            ))}
            <Divider />
            <MenuItem value="">
                {/* 13px is the small button, the same size as the null word. */}
                <span
                    style={{
                        fontSize: 13,
                        fontWeight: value == null ? 600 : 400,
                        color:
                            value == null
                                ? theme.palette.primary.main
                                : undefined,
                    }}
                >
                    null
                </span>
            </MenuItem>
        </TextField>
    );
};
