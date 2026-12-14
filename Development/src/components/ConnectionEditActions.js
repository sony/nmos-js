import React from 'react';
import { Link } from 'react-router';
import { Button, TopToolbar } from 'react-admin';
import { useTheme } from '@mui/material/styles';
import ShowIcon from '@mui/icons-material/RemoveRedEye';

export default function ConnectionEditActions({ showPath }) {
    const theme = useTheme();
    return (
        <TopToolbar
            style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'flex-start',
                paddingTop: theme.spacing(4),
                paddingBottom: 0,
                paddingRight: theme.spacing(2),
                minHeight: theme.spacing(5),
            }}
        >
            <Button label={'Show'} component={Link} to={`${showPath}/staged`}>
                <ShowIcon />
            </Button>
        </TopToolbar>
    );
}
