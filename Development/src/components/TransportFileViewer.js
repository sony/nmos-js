import React from 'react';
import { Card, CardContent, IconButton, Typography } from '@material-ui/core';
import { Labeled, useNotify } from 'react-admin';
import copy from 'clipboard-copy';
import get from 'lodash/get';
import { ContentCopyIcon, RuleIcon } from '../icons';
import { buildSdpokerLaunchUrl } from '../settings';

const TransportFileViewer = ({ endpoint, typeEndpoint, ...props }) => {
    const notify = useNotify();
    const handleCopy = () => {
        copy(data).then(() => {
            notify('Transport file copied');
        });
    };

    const data = get(props.record, endpoint);
    if (!data) {
        return (
            <Labeled label="Transport File Data">
                <span />
            </Labeled>
        );
    }

    // SDPoker gets the SDP itself, because a Receiver's transport file has no
    // address of its own
    const sdpoker_href =
        get(props.record, typeEndpoint) === 'application/sdp'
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
