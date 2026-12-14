import React from 'react';
import {
    Button,
    EditButton,
    ListButton,
    TopToolbar,
    useRecordContext,
    useResourceContext,
} from 'react-admin';
import { useLocation } from 'react-router';
import JsonIcon from '../icons/JsonIcon';
import { useTheme } from '@mui/material/styles';
import { concatUrl } from '../settings';
import { resourceUrl } from '../dataProvider';

// cf. ResourceShowActions
export default function MappingShowActions() {
    const record = useRecordContext();
    const resource = useResourceContext();
    let json_href;
    const theme = useTheme();
    const tab = useLocation().pathname.split('/').pop();
    if (record) {
        if (tab === 'active_map' && record.$channelmappingAPI) {
            json_href = concatUrl(record.$channelmappingAPI, '/map/active');
        } else if (tab === 'activations' && record.$channelmappingAPI) {
            json_href = concatUrl(
                record.$channelmappingAPI,
                '/map/activations'
            );
        } else {
            json_href = resourceUrl(resource, `/${record.id}`);
        }
    }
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
            {json_href ? (
                <Button
                    label={'Raw'}
                    title={`View raw\n${json_href}`}
                    href={json_href}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    <JsonIcon />
                </Button>
            ) : null}
            {record && tab === 'active_map' && record.$channelmappingAPI ? (
                <EditButton record={record} />
            ) : null}
            <ListButton label={'List'} title={'Return to /' + resource} />
        </TopToolbar>
    );
}
