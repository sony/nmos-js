import React from 'react';
import { NavLink } from 'react-router-dom';
import { Button, ListButton, TopToolbar, useRecordContext } from 'react-admin';
import get from 'lodash/get';
import EditIcon from '@material-ui/icons/Edit';
import { RuleIcon } from '../icons';
import JsonIcon from '../icons/JsonIcon';
import { useTheme } from '@material-ui/styles';
import { buildSdpokerLaunchUrl, concatUrl } from '../settings';
import { resourceUrl } from '../dataProvider';

// cf. ResourceShowActions
export default function ConnectionShowActions({ basePath, id, resource }) {
    const { record } = useRecordContext();

    let json_href;
    let sdpoker_href;
    if (record) {
        const tab = window.location.href.split('/').pop();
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
            json_href = resourceUrl(resource, `/${id}`);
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
            <ListButton
                label={'List'}
                title={'Return to ' + basePath}
                basePath={basePath}
            />
            {get(record, '$connectionAPI') != null ? (
                <Button
                    label={'Edit'}
                    component={NavLink}
                    to={`${basePath}/${id}`}
                >
                    <EditIcon />
                </Button>
            ) : null}
        </TopToolbar>
    );
}
