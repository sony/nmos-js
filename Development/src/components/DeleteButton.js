import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    Button,
    useDelete,
    useNotify,
    useRefresh,
    useResourceContext,
} from 'react-admin';
import get from 'lodash/get';
import makeStyles from '@mui/styles/makeStyles';
import { alpha } from '@mui/material/styles';
import DeleteIcon from '@mui/icons-material/Delete';

const useStyles = makeStyles(theme => ({
    contained: {
        color: theme.palette.error.contrastText,
        backgroundColor: theme.palette.error.main,
        '&:hover': {
            backgroundColor: theme.palette.error.dark,
            // Reset on touch devices, it doesn't add specificity
            '@media (hover: none)': {
                backgroundColor: theme.palette.error.main,
            },
        },
    },
    text: {
        color: theme.palette.error.main,
        '&:hover': {
            backgroundColor: alpha(
                theme.palette.error.main,
                theme.palette.action.hoverOpacity
            ),
            // Reset on touch devices, it doesn't add specificity
            '@media (hover: none)': {
                backgroundColor: 'transparent',
            },
        },
    },
}));

const DeleteButton = ({
    resource: resourceProp,
    id,
    record,
    variant = 'contained',
    size,
}) => {
    const resource = useResourceContext({ resource: resourceProp });
    const classes = useStyles();
    const notify = useNotify();
    const refresh = useRefresh();
    const navigate = useNavigate();
    const location = useLocation();
    // the callbacks are given to the hook rather than to deleteOne, since
    // deleting from a list unmounts this button before the call returns
    const [deleteOne, { isPending }] = useDelete(
        resource,
        { id, previousData: record },
        {
            onSuccess: () => {
                notify('Element deleted', { type: 'info' });
                if (location.pathname === `/${resource}`) {
                    refresh();
                } else {
                    navigate(`/${resource}`);
                }
            },
            onError: error => {
                if (error.hasOwnProperty('body')) {
                    notify(
                        get(error.body, 'error') +
                            ' - ' +
                            get(error.body, 'code') +
                            ' - ' +
                            get(error.body, 'debug'),
                        { type: 'warning' }
                    );
                }
                notify(error.toString(), { type: 'warning' });
            },
        }
    );
    return (
        <Button
            className={
                variant === 'contained' ? classes.contained : classes.text
            }
            disabled={isPending}
            onClick={() => deleteOne()}
            label="Delete"
            variant={variant}
            size={size ? size : variant === 'contained' ? 'medium' : 'small'}
        >
            <DeleteIcon />
        </Button>
    );
};

export default DeleteButton;
