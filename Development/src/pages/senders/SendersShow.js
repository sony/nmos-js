import React, { Fragment, useEffect, useState } from 'react';
import { Link, Route, Routes, useLocation, useParams } from 'react-router';
import { Box, IconButton, Paper, Tab, Tabs, Typography } from '@mui/material';
import {
    BooleanField,
    Labeled,
    ReferenceField,
    ShowContextProvider,
    ShowView,
    SimpleShowLayout,
    TextField,
    useCreatePath,
    useNotify,
    useRecordContext,
    useResourceContext,
    useShowController,
} from 'react-admin';
import { get, has } from 'lodash';
import copy from 'clipboard-copy';
import { useTheme } from '@mui/material/styles';
import emphasizedPaper from '../../theme/emphasizedPaper';
import { ActivationModeField } from '../../components/ActivationMode';
import ActiveField from '../../components/ActiveField';
import LinkChipField from '../../components/LinkChipField';
import ConnectionShowActions from '../../components/ConnectionShowActions';
import HintedTab from '../../components/HintedTab';
import {
    CONNECTION_API_NOT_AVAILABLE,
    missingTransportFileHint,
} from '../../components/controlApiMessages';
import ItemArrayField from '../../components/ItemArrayField';
import AnnotationFields, {
    AnnotationTagsField,
    AnnotationTextField,
} from '../../components/AnnotationFields';
import {
    ParameterField,
    TRANSPORTS,
} from '../../components/ParameterRegisters';
import ResourceTitle from '../../components/ResourceTitle';
import SanitizedDivider from '../../components/SanitizedDivider';
import TAIField from '../../components/TAIField';
import UrlField from '../../components/URLField';
import labelize from '../../components/labelize';
import { ContentCopyIcon } from '../../icons';
import SenderTransportParamsCardsGrid from './SenderTransportParams';
import { queryVersion } from '../../settings';

export const SendersShow = props => {
    const controllerProps = useShowController(props);
    return (
        <ShowContextProvider value={controllerProps}>
            <SendersShowView />
        </ShowContextProvider>
    );
};

const SendersShowView = () => {
    const record = useRecordContext();
    const resource = useResourceContext();
    const location = useLocation();
    const { id } = useParams();
    const createPath = useCreatePath();
    const showPath = createPath({ resource, id, type: 'show' });

    const [useConnectionAPI, setUseConnectionAPI] = useState(false);

    useEffect(() => {
        if (get(record, '$connectionAPI') !== undefined) {
            setUseConnectionAPI(true);
        } else {
            setUseConnectionAPI(false);
        }
    }, [record]);

    const disabledHint = key => {
        if (get(record, '$connectionAPI') === null) {
            return CONNECTION_API_NOT_AVAILABLE;
        }
        if (
            key === 'transportfile' &&
            useConnectionAPI &&
            !get(record, '$transportfile')
        ) {
            return missingTransportFileHint(get(record, 'transport'));
        }
        return '';
    };

    const theme = useTheme();
    const tabBackgroundColor = emphasizedPaper(theme);
    return (
        <>
            <div style={{ display: 'flex' }}>
                <Paper
                    style={{
                        alignSelf: 'flex-end',
                        background: tabBackgroundColor,
                    }}
                >
                    <Tabs
                        value={location.pathname.replace(/\/$/, '')}
                        indicatorColor="primary"
                        textColor="primary"
                    >
                        <Tab
                            label="Summary"
                            value={showPath}
                            component={Link}
                            to={`${showPath}/`}
                        />
                        {['active', 'staged', 'transportfile'].map(key => (
                            <HintedTab
                                key={key}
                                hint={disabledHint(key)}
                                label={labelize(key)}
                                value={`${showPath}/${key}`}
                                component={Link}
                                to={`${showPath}/${key}`}
                                disabled={
                                    !get(record, `$${key}`) || !useConnectionAPI
                                }
                            />
                        ))}
                    </Tabs>
                </Paper>
                <span style={{ flexGrow: 1 }} />
                <ConnectionShowActions />
            </div>
            <Routes>
                <Route path="" element={<ShowSummaryTab record={record} />} />
                <Route
                    path="active"
                    element={<ShowActiveTab record={record} />}
                />
                <Route
                    path="staged"
                    element={<ShowStagedTab record={record} />}
                />
                <Route
                    path="transportfile"
                    element={<ShowTransportFileTab record={record} />}
                />
            </Routes>
        </>
    );
};

const ShowSummaryTab = ({ record }) => {
    return (
        <ShowView title={<ResourceTitle />} actions={<Fragment />}>
            <SimpleShowLayout>
                <TextField label="ID" source="id" name="id" />
                <TAIField source="version" />
                <AnnotationFields>
                    <AnnotationTextField source="label" />
                    <AnnotationTextField source="description" />
                    <AnnotationTagsField />
                </AnnotationFields>
                <SanitizedDivider />
                <ParameterField
                    source="transport"
                    register={TRANSPORTS}
                    name="transport"
                />
                <UrlField
                    style={{ fontSize: '14px' }}
                    label="Manifest Address"
                    source="manifest_href"
                />
                {queryVersion() >= 'v1.2' && (
                    <ItemArrayField
                        label="Interface Bindings"
                        source="interface_bindings"
                    />
                )}
                {queryVersion() >= 'v1.2' && (
                    <ActiveField
                        label="Active"
                        record={record}
                        resource="senders"
                    />
                )}
                {
                    // BCP-006-01 NMOS With JPEG XS requires some additional Sender attributes
                    // but the media type is a Flow attribute
                    // and these attributes may also be used with other media types
                }
                {queryVersion() >= 'v1.3' && has(record, 'bit_rate') && (
                    <TextField label="Bit Rate" source="bit_rate" />
                )}
                {queryVersion() >= 'v1.3' &&
                    has(record, 'packet_transmission_mode') && (
                        <TextField
                            label="Packet Transmission Mode"
                            source="packet_transmission_mode"
                        />
                    )}
                {queryVersion() >= 'v1.3' &&
                    has(record, 'st2110_21_sender_type') && (
                        <TextField
                            label="ST 2110-21 Sender Type"
                            source="st2110_21_sender_type"
                        />
                    )}
                <SanitizedDivider />
                <ReferenceField
                    label="Flow"
                    source="flow_id"
                    reference="flows"
                    link="show"
                >
                    <LinkChipField />
                </ReferenceField>
                <ReferenceField
                    label="Device"
                    source="device_id"
                    reference="devices"
                    link="show"
                >
                    <LinkChipField />
                </ReferenceField>
                {queryVersion() >= 'v1.2' &&
                    get(record, 'subscription.receiver_id') && (
                        <ReferenceField
                            label="Receiver"
                            source="subscription.receiver_id"
                            reference="receivers"
                            link="show"
                        >
                            <LinkChipField />
                        </ReferenceField>
                    )}
            </SimpleShowLayout>
        </ShowView>
    );
};

const ShowActiveTab = ({ record }) => {
    return (
        <ShowView title={<ResourceTitle />} actions={<Fragment />}>
            <SimpleShowLayout>
                <TextField label="ID" source="id" />
                {get(record, '$active.receiver_id') && (
                    <ReferenceField
                        label="Receiver"
                        source="$active.receiver_id"
                        reference="receivers"
                        link="show"
                    >
                        <LinkChipField />
                    </ReferenceField>
                )}
                <BooleanField
                    label="Master Enable"
                    source="$active.master_enable"
                />
                <ActivationModeField
                    label="Activation Mode"
                    source="$active.activation.mode"
                />
                <TAIField
                    label="Requested Time"
                    source="$active.activation.requested_time"
                    mode="$active.activation.mode"
                />
                <TAIField
                    label="Activation Time"
                    source="$active.activation.activation_time"
                />
                <ParameterField
                    label="Transport Type"
                    source="$transporttype"
                    register={TRANSPORTS}
                />
                <SenderTransportParamsCardsGrid
                    label="Transport Parameters"
                    data={get(record, '$active.transport_params', [])}
                />
            </SimpleShowLayout>
        </ShowView>
    );
};

const ShowStagedTab = ({ record }) => {
    return (
        <ShowView title={<ResourceTitle />} actions={<Fragment />}>
            <SimpleShowLayout>
                <TextField label="ID" source="id" />
                {get(record, '$staged.receiver_id') && (
                    <ReferenceField
                        label="Receiver"
                        source="$staged.receiver_id"
                        reference="receivers"
                        link="show"
                    >
                        <LinkChipField />
                    </ReferenceField>
                )}
                <BooleanField
                    label="Master Enable"
                    source="$staged.master_enable"
                />
                <ActivationModeField
                    label="Activation Mode"
                    source="$staged.activation.mode"
                />
                <TAIField
                    label="Requested Time"
                    source="$staged.activation.requested_time"
                    mode="$staged.activation.mode"
                />
                <TAIField
                    label="Activation Time"
                    source="$staged.activation.activation_time"
                />
                <ParameterField
                    label="Transport Type"
                    source="$transporttype"
                    register={TRANSPORTS}
                />
                <SenderTransportParamsCardsGrid
                    label="Transport Parameters"
                    data={get(record, '$staged.transport_params', [])}
                />
            </SimpleShowLayout>
        </ShowView>
    );
};

const ShowTransportFileTab = ({ record }) => {
    const notify = useNotify();
    const handleCopy = () => {
        copy(get(record, '$transportfile')).then(() => {
            notify('Transport file copied');
        });
    };

    return (
        <ShowView
            record={record}
            title={<ResourceTitle />}
            actions={<Fragment />}
        >
            <SimpleShowLayout>
                <TextField label="Type" source="$transportfiletype" />
                <Labeled label="Data">
                    <Box>
                        <IconButton
                            onClick={handleCopy}
                            style={{ float: 'right' }}
                            title="Copy"
                            size="large"
                        >
                            <ContentCopyIcon fontSize="small" />
                        </IconButton>
                        <pre style={{ fontFamily: 'inherit' }}>
                            <Typography style={{ fontFamily: 'monospace' }}>
                                {get(record, '$transportfile')}
                            </Typography>
                        </pre>
                    </Box>
                </Labeled>
            </SimpleShowLayout>
        </ShowView>
    );
};

export default SendersShow;
