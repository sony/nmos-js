import React from 'react';
import { Box, Card, CardContent, IconButton, Typography } from '@mui/material';
import { Labeled, useNotify, useRecordContext } from 'react-admin';
import copy from 'clipboard-copy';
import get from 'lodash/get';
import { ContentCopyIcon, RuleIcon } from '../icons';
import { buildSdpokerLaunchUrl } from '../settings';

const TransportFileViewer = ({ endpoint, typeEndpoint, ...props }) => {
    const record = useRecordContext(props);
    const notify = useNotify();
    const handleCopy = () => {
        copy(data).then(() => {
            notify('Transport file copied');
        });
    };

    const data = get(record, endpoint);
    if (!data) {
        return (
            <Labeled label="Transport File Data">
                <Box component="span" />
            </Labeled>
        );
    }

    // SDPoker gets the SDP itself, because a Receiver's transport file has no
    // address of its own
    const sdpoker_href =
        get(record, typeEndpoint) === 'application/sdp'
            ? buildSdpokerLaunchUrl(data)
            : null;

    return (
        <Labeled label="Transport File Data">
            <Card elevation={3}>
                <CardContent>
                    <IconButton
                        onClick={handleCopy}
                        style={{ float: 'right' }}
                        title="Copy"
                        size="large"
                    >
                        <ContentCopyIcon fontSize="small" />
                    </IconButton>
                    {sdpoker_href ? (
                        <IconButton
                            href={sdpoker_href}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ float: 'right' }}
                            title={`Validate with SDPoker\n${sdpoker_href.split('#')[0]}`}
                            aria-label="Validate with SDPoker"
                            size="large"
                        >
                            <RuleIcon fontSize="small" />
                        </IconButton>
                    ) : null}
                    <pre style={{ fontFamily: 'inherit' }}>
                        <Typography style={{ fontFamily: 'monospace' }}>
                            {data}
                        </Typography>
                    </pre>
                </CardContent>
            </Card>
        </Labeled>
    );
};

export default TransportFileViewer;
