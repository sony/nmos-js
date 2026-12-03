import React from 'react';
import { useFormState } from 'react-final-form';
import { Button, Tooltip } from '@material-ui/core';
import { Toolbar } from 'react-admin';
import get from 'lodash/get';
import {
    ActivateImmediateIcon,
    ActivateScheduledIcon,
    CancelScheduledActivationIcon,
    StageIcon,
} from '../icons';
import { CONNECTION_API_NOT_AVAILABLE } from './controlApiMessages';

const ConnectionEditToolbar = ({ handleSubmitWithRedirect, record }) => {
    const formState = useFormState().values;
    const unavailable = get(record, '$connectionAPI') === null;
    const buttonProps = (() => {
        if (get(formState, '$staged.activation.activation_time')) {
            return [
                'Cancel Scheduled Activation',
                <CancelScheduledActivationIcon />,
            ];
        }
        switch (get(formState, '$staged.activation.mode')) {
            case 'activate_immediate':
                return ['Activate', <ActivateImmediateIcon />];
            case 'activate_scheduled_relative':
            case 'activate_scheduled_absolute':
                return ['Activate Scheduled', <ActivateScheduledIcon />];
            default:
                return ['Stage', <StageIcon />];
        }
    })();
    const button = (
        <Button
            onClick={() => handleSubmitWithRedirect()}
            variant="contained"
            color="primary"
            disabled={
                unavailable ||
                (get(formState, '$staged.activation.activation_time') &&
                    get(formState, '$staged.activation.mode') !== null)
            }
            startIcon={buttonProps[1]}
        >
            {buttonProps[0]}
        </Button>
    );
    return (
        <Toolbar>
            <>
                {unavailable ? (
                    // a disabled button does not fire the mouse events a
                    // tooltip needs, so anchor the hint on a wrapper
                    <Tooltip arrow title={CONNECTION_API_NOT_AVAILABLE}>
                        <span>{button}</span>
                    </Tooltip>
                ) : (
                    button
                )}
            </>
        </Toolbar>
    );
};

export default ConnectionEditToolbar;
