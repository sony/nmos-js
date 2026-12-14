import { Fragment, useEffect, useState } from 'react';
import {
    ArrayField,
    BooleanField,
    Loading,
    ReferenceField,
    ReferenceManyField,
    ShowContextProvider,
    ShowView,
    SimpleShowLayout,
    SingleFieldList,
    TextField,
    useCreatePath,
    useNotify,
    useRecordContext,
    useRefresh,
    useResourceContext,
    useShowController,
} from 'react-admin';
import {
    Button,
    Paper,
    Tab,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    Tabs,
    Typography,
} from '@mui/material';
import { Link, Route, Routes, useLocation, useParams } from 'react-router';
import { get, isEmpty, map } from 'lodash';
import { useTheme } from '@mui/material/styles';
import emphasizedPaper from '../../theme/emphasizedPaper';
import LinkChipField from '../../components/LinkChipField';
import AnnotationFields, {
    AnnotationTagsField,
    AnnotationTextField,
} from '../../components/AnnotationFields';
import {
    CONTROL_TYPES,
    DEVICE_TYPES,
    ParameterField,
    unversionedParameter,
} from '../../components/ParameterRegisters';
import ResourceTitle from '../../components/ResourceTitle';
import SanitizedDivider from '../../components/SanitizedDivider';
import TAIField from '../../components/TAIField';
import UnsortableDatagrid from '../../components/UnsortableDatagrid';
import { ActivationModeField } from '../../components/ActivationMode';
import UrlField from '../../components/URLField';
import { CancelScheduledActivationIcon } from '../../icons';
import labelize from '../../components/labelize';
import dataProvider from '../../dataProvider';
import {
    BRIDGE_FORCED,
    bridgeMode,
    buildIs12BrowserLaunchUrl,
    deviceBridgeUrl,
    is12BrowserUrl,
    queryVersion,
} from '../../settings';
import HintedTab from '../../components/HintedTab';
import { CHANNEL_MAPPING_API_NOT_AVAILABLE } from '../../components/controlApiMessages';
import MappingShowActions from '../../components/MappingShowActions';
import ChannelMappingMatrix from './ChannelMappingMatrix';

// Channel Mapping tabs, and the Channel Mapping API data each one needs
const channelMappingTabs = {
    active_map: '$io',
    activations: '$activations',
};

export const DevicesShow = props => {
    const controllerProps = useShowController(props);
    return (
        <ShowContextProvider value={controllerProps}>
            <DevicesShowView />
        </ShowContextProvider>
    );
};

const DevicesShowView = () => {
    const record = useRecordContext();
    const resource = useResourceContext();
    const location = useLocation();
    const { id } = useParams();
    const createPath = useCreatePath();
    const showPath = createPath({ resource, id, type: 'show' });
    const [useChannelMappingAPI, setChannelMappingAPI] = useState(false);
    useEffect(() => {
        if (get(record, '$channelmappingAPI') !== undefined) {
            setChannelMappingAPI(true);
        } else {
            setChannelMappingAPI(false);
        }
    }, [record]);

    const disabledHint =
        get(record, '$channelmappingAPI') === null
            ? CHANNEL_MAPPING_API_NOT_AVAILABLE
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
                        {Object.entries(channelMappingTabs).map(
                            ([key, source]) => (
                                <HintedTab
                                    key={key}
                                    hint={disabledHint}
                                    label={labelize(key)}
                                    value={`${showPath}/${key}`}
                                    component={Link}
                                    to={`${showPath}/${key}`}
                                    disabled={
                                        !get(record, source) ||
                                        !useChannelMappingAPI
                                    }
                                />
                            )
                        )}
                    </Tabs>
                </Paper>
                <span style={{ flexGrow: 1 }} />
                <MappingShowActions />
            </div>
            <Routes>
                <Route path="" element={<ShowSummaryTab record={record} />} />
                <Route
                    path="active_map"
                    element={<ShowActiveMapTab record={record} />}
                />
                <Route
                    path="activations"
                    element={<ShowActivationsTab record={record} />}
                />
            </Routes>
        </>
    );
};

const ControlAddressField = ({
    record: recordProp,
    source = 'href',
    deviceLabel,
    deviceId,
}) => {
    const record = useRecordContext({ record: recordProp });
    const href = get(record, source);
    const isDeviceControlProtocol =
        unversionedParameter(get(record, 'type')) === 'urn:x-nmos:control:ncp';

    if (isDeviceControlProtocol) {
        // Forced Bridge: IS-12 launches against the bridge NCP path, not the
        // Device control href. Auto / No Bridge keep the advertised href.
        let ncpHref = href;
        if (bridgeMode() === BRIDGE_FORCED && deviceId) {
            const version = (get(record, 'type') || '').split('/').pop();
            if (version) {
                try {
                    const url = new URL(
                        deviceBridgeUrl(deviceId, 'ncp', version)
                    );
                    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
                    ncpHref = url.toString();
                } catch (e) {
                    // fall back to the Device href
                }
            }
        }
        const launchUrl = buildIs12BrowserLaunchUrl(ncpHref, deviceLabel);
        const disabled = !is12BrowserUrl() || !launchUrl;

        if (disabled) {
            return (
                <Typography
                    color="textSecondary"
                    variant="body2"
                    title="Set IS-12 Browser in Settings"
                >
                    {href}
                </Typography>
            );
        }

        return (
            <Typography
                color="textPrimary"
                component="a"
                href={launchUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="body2"
                style={{ textDecoration: 'underline' }}
                title={`Open IS-12 Browser\n${ncpHref}`}
            >
                {href}
            </Typography>
        );
    }

    return <UrlField record={record} source={source} />;
};

const ShowSummaryTab = ({ record }) => {
    return (
        <ShowView title={<ResourceTitle />} actions={<Fragment />}>
            <SimpleShowLayout>
                <TextField label="ID" source="id" />
                <TAIField source="version" />
                <AnnotationFields>
                    <AnnotationTextField source="label" />
                    {queryVersion() >= 'v1.1' && (
                        <AnnotationTextField source="description" />
                    )}
                    {queryVersion() >= 'v1.1' && <AnnotationTagsField />}
                </AnnotationFields>
                <SanitizedDivider />
                <ParameterField source="type" register={DEVICE_TYPES} />
                {queryVersion() >= 'v1.1' && (
                    <ArrayField source="controls">
                        <UnsortableDatagrid>
                            <ControlAddressField
                                source="href"
                                label="Address"
                                deviceId={record?.id}
                                deviceLabel={record?.label}
                            />
                            <ParameterField
                                source="type"
                                register={CONTROL_TYPES}
                            />
                            {queryVersion() >= 'v1.3' && (
                                <BooleanField source="authorization" />
                            )}
                        </UnsortableDatagrid>
                    </ArrayField>
                )}
                <ReferenceField
                    label="Node"
                    source="node_id"
                    reference="nodes"
                    link="show"
                >
                    <LinkChipField />
                </ReferenceField>
                <ReferenceManyField
                    label="Receivers"
                    reference="receivers"
                    target="device_id"
                >
                    <SingleFieldList linkType="show">
                        <LinkChipField />
                    </SingleFieldList>
                </ReferenceManyField>
                <ReferenceManyField
                    label="Senders"
                    reference="senders"
                    target="device_id"
                >
                    <SingleFieldList linkType="show">
                        <LinkChipField />
                    </SingleFieldList>
                </ReferenceManyField>
                <ReferenceManyField
                    label="Sources"
                    reference="sources"
                    target="device_id"
                >
                    <SingleFieldList linkType="show">
                        <LinkChipField />
                    </SingleFieldList>
                </ReferenceManyField>
                <ReferenceManyField
                    label="Flows"
                    reference="flows"
                    target="device_id"
                >
                    <SingleFieldList linkType="show">
                        <LinkChipField />
                    </SingleFieldList>
                </ReferenceManyField>
            </SimpleShowLayout>
        </ShowView>
    );
};

const ShowActiveMapTab = ({ record }) => {
    if (!get(record, '$active.map')) return <Loading />;
    return (
        <ShowView title={<ResourceTitle />} actions={<Fragment />}>
            <SimpleShowLayout>
                <ChannelMappingMatrix
                    record={record}
                    isShow={true}
                    mapping={get(record, '$active.map')}
                />
            </SimpleShowLayout>
        </ShowView>
    );
};

// the changed output channels of a pending activation, e.g. 'output0 (0, 1)'
const actionSummary = action =>
    map(
        action,
        (channels, outputId) =>
            `${outputId} (${Object.keys(channels).join(', ')})`
    ).join('; ');

const CancelActivationButton = ({ record, activationId }) => {
    const notify = useNotify();
    const refresh = useRefresh();
    const [cancelling, setCancelling] = useState(false);
    return (
        <Button
            color="primary"
            disabled={cancelling}
            onClick={async () => {
                setCancelling(true);
                try {
                    await dataProvider('DELETE', 'devices', {
                        id: record.id,
                        activationId,
                        previousData: record,
                    });
                    notify('Channel Mapping activation cancelled', {
                        type: 'info',
                    });
                    refresh();
                } catch (error) {
                    notify(error.toString(), { type: 'warning' });
                    setCancelling(false);
                }
            }}
            startIcon={<CancelScheduledActivationIcon />}
        >
            Cancel
        </Button>
    );
};

// cf. ObjectField
const ActivationsField = props => {
    const record = useRecordContext(props);
    const activations = get(record, props.source);
    if (isEmpty(activations)) {
        return (
            <Typography variant="body2">{'No pending activations'}</Typography>
        );
    }
    return (
        <Table size="small">
            <TableHead>
                <TableRow>
                    <TableCell>ID</TableCell>
                    <TableCell>Mode</TableCell>
                    <TableCell>Requested Time</TableCell>
                    <TableCell>Activation Time</TableCell>
                    <TableCell>Action</TableCell>
                    <TableCell />
                </TableRow>
            </TableHead>
            <TableBody>
                {map(activations, (activation, activationId) => (
                    <TableRow key={activationId}>
                        <TableCell>{activationId}</TableCell>
                        <TableCell>
                            <ActivationModeField
                                record={activation}
                                source="activation.mode"
                            />
                        </TableCell>
                        <TableCell>
                            <TAIField
                                record={activation}
                                source="activation.requested_time"
                                mode="activation.mode"
                            />
                        </TableCell>
                        <TableCell>
                            <TAIField
                                record={activation}
                                source="activation.activation_time"
                            />
                        </TableCell>
                        <TableCell>
                            {actionSummary(get(activation, 'action'))}
                        </TableCell>
                        <TableCell>
                            <CancelActivationButton
                                record={record}
                                activationId={activationId}
                            />
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
};

const ShowActivationsTab = ({ record }) => {
    if (!record || get(record, '$activations') === undefined) {
        return <Loading />;
    }
    return (
        <ShowView title={<ResourceTitle />} actions={<Fragment />}>
            <SimpleShowLayout>
                <ActivationsField label="Pending" source="$activations" />
            </SimpleShowLayout>
        </ShowView>
    );
};

export default DevicesShow;
