import React from 'react';
import {
    Button,
    CreateButton,
    TopToolbar,
    useResourceDefinition,
} from 'react-admin';
import { useTheme } from '@mui/material/styles';
import JsonIcon from '../icons/JsonIcon';

const ListActions = ({ url }) => {
    const theme = useTheme();
    const { hasCreate } = useResourceDefinition();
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
            {url && (
                <Button
                    label={'Raw'}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ float: 'right' }}
                    title={`View raw\n${url}`}
                >
                    <JsonIcon />
                </Button>
            )}
            {hasCreate && <CreateButton />}
        </TopToolbar>
    );
};

export default ListActions;
