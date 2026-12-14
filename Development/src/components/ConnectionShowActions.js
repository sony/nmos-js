import React from 'react';
import { NavLink, useLocation } from 'react-router';
import {
    Button,
    ListButton,
    TopToolbar,
    useCreatePath,
    useRecordContext,
    useResourceContext,
} from 'react-admin';
import get from 'lodash/get';
import EditIcon from '@mui/icons-material/Edit';
import { RuleIcon } from '../icons';
import JsonIcon from '../icons/JsonIcon';
import { useTheme } from '@mui/material/styles';
import { buildSdpokerLaunchUrl, concatUrl } from '../settings';
import { resourceUrl } from '../dataProvider';

// cf. ResourceShowActions
export default function ConnectionShowActions() {
    const record = useRecordContext();
    const resource = useResourceContext();
    const location = useLocation();
    const createPath = useCreatePath();

    let json_href;
    let sdpoker_href;
    if (record) {
        const tab = location.pathname.split('/').pop();
        if (tab === 'active' || tab === 'staged' || tab === 'transportfile') {
            if (record.$connectionAPI) {
                json_href = concatUrl(record.$connectionAPI, `/${tab}`);
            }
            // SDPoker gets the SDP that nmos-js fetched, so that it needs no
            // access to the Node, or the NMOS Bridge, itself
            if (
                tab === 'transportfile' &&
                record.$transportfiletype === 'application/sdp' &&
                typeof record.$transportfile === 'string'
            ) {
                sdpoker_href = buildSdpokerLaunchUrl(record.$transportfile);
            }
        } else if (tab === 'connect') {
        } else {
            json_href = resourceUrl(resource, `/${record.id}`);
        }
    }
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
            {sdpoker_href ? (
                <Button
                    label={'Validate'}
                    title={`Validate with SDPoker\n${sdpoker_href.split('#')[0]}`}
                    href={sdpoker_href}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    <RuleIcon />
                </Button>
            ) : null}
            <ListButton label={'List'} title={'Return to /' + resource} />
            {get(record, '$connectionAPI') != null ? (
                <Button
                    label={'Edit'}
                    component={NavLink}
                    to={createPath({ resource, id: record.id, type: 'edit' })}
                >
                    <EditIcon />
                </Button>
            ) : null}
        </TopToolbar>
    );
}
