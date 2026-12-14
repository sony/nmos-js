import React, { Fragment, useEffect, useState } from 'react';
import { Link, Route, Routes, useLocation, useParams } from 'react-router';
import { Paper, Tab, Tabs } from '@mui/material';
import {
    BooleanField,
    Loading,
    ReferenceField,
    ShowContextProvider,
    ShowView,
    SimpleShowLayout,
    TextField,
    useCreatePath,
    useRecordContext,
    useResourceContext,
    useShowController,
} from 'react-admin';
import get from 'lodash/get';
import { useTheme } from '@mui/material/styles';
import emphasizedPaper from '../../theme/emphasizedPaper';
import { ActivationModeField } from '../../components/ActivationMode';
import ActiveField from '../../components/ActiveField';
import LinkChipField from '../../components/LinkChipField';
import ConnectionShowActions from '../../components/ConnectionShowActions';
import HintedTab from '../../components/HintedTab';
import { CONNECTION_API_NOT_AVAILABLE } from '../../components/controlApiMessages';
import ItemArrayField from '../../components/ItemArrayField';
import AnnotationFields, {
    AnnotationTagsField,
    AnnotationTextField,
} from '../../components/AnnotationFields';
import {
    FORMATS,
    ParameterField,
    TRANSPORTS,
    transportOmitsTransportFile,
} from '../../components/ParameterRegisters';
import ResourceTitle from '../../components/ResourceTitle';
import SanitizedDivider from '../../components/SanitizedDivider';
import TAIField from '../../components/TAIField';
import TransportFileViewer from '../../components/TransportFileViewer';
import labelize from '../../components/labelize';
import ConnectionManagementTab from './ConnectionManagementTab';
import ReceiverConstraintSets from './ReceiverConstraintSets';
import ReceiverTransportParamsCardsGrid from './ReceiverTransportParams';
import { queryVersion } from '../../settings';

export const ReceiversShow = props => {
    const controllerProps = useShowController(props);
    return (
        <ShowContextProvider value={controllerProps}>
            <ReceiversShowView />
        </ShowContextProvider>
    );
};

const ReceiversShowView = () => {
    const record = useRecordContext();
    const resource = useResourceContext();
    const location = useLocation();
    const { id } = useParams();
    const createPath = useCreatePath();
    const showPath = createPath({ resource, id, type: 'show' });

    const [useConnectionAPI, setUseConnectionAPI] = useState(false);
    const [connectTab, setConnectTab] = useState(() => <Loading />);

    useEffect(() => {
        if (get(record, '$connectionAPI') !== undefined) {
            setUseConnectionAPI(true);
        } else {
            setUseConnectionAPI(false);
        }
    }, [record]);

    useEffect(() => {
        if (record) {
            setConnectTab(() => (
                <ConnectionManagementTab receiverData={record} />
            ));
        }
    }, [record]);

    const disabledHint =
        get(record, '$connectionAPI') === null
            ? CONNECTION_API_NOT_AVAILABLE
            : '';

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
                        {['active', 'staged'].map(key => (
                            <HintedTab
                                key={key}
                                hint={disabledHint}
                                label={labelize(key)}
                                value={`${showPath}/${key}`}
                                component={Link}
                                to={`${showPath}/${key}`}
                                disabled={
                                    !get(record, `$${key}`) || !useConnectionAPI
                                }
                                name={key}
                            />
                        ))}
                        <HintedTab
                            hint={disabledHint}
                            label="Connect"
                            value={`${showPath}/connect`}
                            component={Link}
                            to={`${showPath}/connect`}
                            disabled={
                                !get(record, '$staged') || !useConnectionAPI
                            }
                            name="connect"
                        />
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
                <Route path="connect" element={connectTab} />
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
                {queryVersion() >= 'v1.2' && (
                    <ItemArrayField
                        label="Interface Bindings"
                        source="interface_bindings"
                    />
                )}
                {get(record, 'caps.media_types') && (
                    <ItemArrayField
                        label="Media Types Capability"
                        source="caps.media_types"
                    />
                )}
                {get(record, 'caps.event_types') && (
                    <ItemArrayField
                        label="Event Types Capability"
                        source="caps.event_types"
                    />
                )}
                {get(record, 'caps.constraint_sets') && (
                    <ReceiverConstraintSets
                        label="Constraint Sets"
                        data={get(record, 'caps.constraint_sets')}
                    />
                )}
                {get(record, 'caps.version') && (
                    <TAIField
                        label="Capabilities Version"
                        source="caps.version"
                    />
                )}
                <ParameterField source="format" register={FORMATS} />
                {queryVersion() >= 'v1.2' && (
                    <ActiveField
                        label="Active"
                        record={record}
                        resource="receivers"
                        name="active"
                    />
                )}
                {queryVersion() >= 'v1.2' &&
                    get(record, 'subscription.sender_id') && (
                        <ReferenceField
                            label="Sender"
                            source="subscription.sender_id"
                            reference="senders"
                            link="show"
                        >
                            <LinkChipField />
                        </ReferenceField>
                    )}
                <SanitizedDivider />
                <ReferenceField
                    label="Device"
                    source="device_id"
                    reference="devices"
                    link="show"
                >
                    <LinkChipField />
                </ReferenceField>
            </SimpleShowLayout>
        </ShowView>
    );
};

const ShowActiveTab = ({ record }) => {
    const showTransportFile = !transportOmitsTransportFile(
        get(record, '$transporttype')
    );
    return (
        <ShowView title={<ResourceTitle />} actions={<Fragment />}>
            <SimpleShowLayout>
                <TextField label="ID" source="id" />
                {get(record, '$active.sender_id') && (
                    <ReferenceField
                        label="Sender"
                        source="$active.sender_id"
                        reference="senders"
                        link="show"
                    >
                        <LinkChipField name="sender" />
                    </ReferenceField>
                )}
                <BooleanField
                    label="Master Enable"
                    source="$active.master_enable"
                    name="master_enable"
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
                <ReceiverTransportParamsCardsGrid
                    label="Transport Parameters"
                    data={get(record, '$active.transport_params', [])}
                />
                {showTransportFile && (
                    <TextField
                        label="Transport File Type"
                        source="$active.transport_file.type"
                    />
                )}
                {showTransportFile && (
                    <TransportFileViewer
                        endpoint="$active.transport_file.data"
                        typeEndpoint="$active.transport_file.type"
                    />
                )}
            </SimpleShowLayout>
        </ShowView>
    );
};

const ShowStagedTab = ({ record }) => {
    const showTransportFile = !transportOmitsTransportFile(
        get(record, '$transporttype')
    );
    return (
        <ShowView title={<ResourceTitle />} actions={<Fragment />}>
            <SimpleShowLayout>
                <TextField label="ID" source="id" />
                {get(record, '$staged.sender_id') && (
                    <ReferenceField
                        label="Sender"
                        source="$staged.sender_id"
                        reference="senders"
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
                <ReceiverTransportParamsCardsGrid
                    label="Transport Parameters"
                    data={get(record, '$staged.transport_params', [])}
                />
                {showTransportFile && (
                    <TextField
                        label="Transport File Type"
                        source="$staged.transport_file.type"
                    />
                )}
                {showTransportFile && (
                    <TransportFileViewer
                        endpoint="$staged.transport_file.data"
                        typeEndpoint="$staged.transport_file.type"
                    />
                )}
            </SimpleShowLayout>
        </ShowView>
    );
};

export default ReceiversShow;
