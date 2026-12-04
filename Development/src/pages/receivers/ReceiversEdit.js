import React, { Fragment } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Paper, Tab, Tabs } from '@mui/material';
import {
    BooleanInput,
    Edit,
    FormDataConsumer,
    SimpleForm,
    TextInput,
    useCreatePath,
    useResourceContext,
} from 'react-admin';
import get from 'lodash/get';
import set from 'lodash/set';
import { useFormContext, useWatch } from 'react-hook-form';
import { useTheme } from '@mui/styles';
import ConnectionEditActions from '../../components/ConnectionEditActions';
import ConnectionEditToolbar from '../../components/ConnectionEditToolbar';
import { ActivationModeInput } from '../../components/ActivationMode';
import TransportParamInput from '../../components/TransportParamInput';
import {
    transportFileType,
    transportOmitsTransportFile,
} from '../../components/ParameterRegisters';
import ResourceTitle from '../../components/ResourceTitle';
import emphasizedPaper from '../../theme/emphasizedPaper';
import ReceiverTransportParamsCardsGrid from './ReceiverTransportParams';

const typedValue = event =>
    event && event.target ? event.target.value : event;

const TransportFileInputs = ({ transport }) => {
    const [dataValue, typeValue] = useWatch({
        name: ['$staged.transport_file.data', '$staged.transport_file.type'],
    });
    const { setValue } = useFormContext();
    const setType = type =>
        setValue('$staged.transport_file.type', type, { shouldDirty: true });

    // A file and its type are both set or both null. The default type
    // appears when data goes from empty to set and type is still empty.
    const onDataChange = event => {
        const next = typedValue(event);
        if (next == null || next === '') {
            setType(null);
            return;
        }
        if (
            (dataValue == null || dataValue === '') &&
            (typeValue == null || typeValue === '')
        ) {
            const fallback = transportFileType(transport);
            if (fallback) setType(fallback);
        }
    };

    return (
        <>
            <TextInput
                label="Transport File Type"
                source="$staged.transport_file.type"
                helperText={false}
                format={value => (value == null ? '' : value)}
                parse={value => (value === '' ? null : value)}
            />
            <TextInput
                label="Transport File Data"
                source="$staged.transport_file.data"
                fullWidth
                multiline
                resettable
                helperText={false}
                format={value => (value == null ? '' : value)}
                parse={value => (value === '' ? null : value)}
                onChange={onDataChange}
            />
        </>
    );
};

const ReceiversEdit = () => {
    const theme = useTheme();
    const location = useLocation();
    const { id } = useParams();
    const resource = useResourceContext();
    const createPath = useCreatePath();
    const showPath = createPath({ resource, id, type: 'show' });
    const editPath = createPath({ resource, id, type: 'edit' });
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
                        value={location.pathname}
                        indicatorColor="primary"
                        textColor="primary"
                    >
                        <Tab
                            label="Summary"
                            component={Link}
                            to={`${showPath}/`}
                        />
                        <Tab
                            label="Active"
                            component={Link}
                            to={`${showPath}/active`}
                        />
                        <Tab
                            label="Staged"
                            value={editPath}
                            component={Link}
                            to={`${showPath}/staged`}
                        />
                        <Tab
                            label="Connect"
                            component={Link}
                            to={`${showPath}/connect`}
                        />
                    </Tabs>
                </Paper>
                <span style={{ flexGrow: 1 }} />
                <ConnectionEditActions showPath={showPath} />
            </div>
            <EditStagedTab showPath={showPath} />
        </>
    );
};

const EditStagedTab = ({ showPath }) => (
    <Edit
        mutationMode="pessimistic"
        title={<ResourceTitle />}
        actions={<Fragment />}
        redirect={`${showPath}/staged`}
        transform={data => {
            // a requested time is only sent with a scheduled activation
            if (
                ![
                    'activate_scheduled_relative',
                    'activate_scheduled_absolute',
                ].includes(get(data, '$staged.activation.mode'))
            ) {
                set(data, '$staged.activation.requested_time', null);
            }
            return data;
        }}
    >
        <SimpleForm toolbar={<ConnectionEditToolbar />}>
            {/* TransportParamInput only so null is indicated the same way as on the transport cards. */}
            <TransportParamInput
                label="Sender ID"
                source="$staged.sender_id"
                nullable
            />
            <BooleanInput
                label="Master Enable"
                source="$staged.master_enable"
                helperText={false}
            />
            <ActivationModeInput
                label="Activation Mode"
                source="$staged.activation.mode"
                helperText={false}
            />
            <FormDataConsumer>
                {({ formData, ...rest }) => {
                    switch (get(formData, '$staged.activation.mode')) {
                        case 'activate_scheduled_relative':
                            return (
                                <TextInput
                                    label="Requested Time"
                                    source="$staged.activation.requested_time"
                                    {...rest}
                                    helperText={false}
                                />
                            );
                        case 'activate_scheduled_absolute':
                            return (
                                <TextInput
                                    label="Requested Time"
                                    source="$staged.activation.requested_time"
                                    {...rest}
                                    helperText={false}
                                />
                            );
                        default:
                            return null;
                    }
                }}
            </FormDataConsumer>
            <ReceiverTransportParamsCardsGrid />
            <FormDataConsumer>
                {({ formData }) => {
                    const type = get(formData, '$transporttype');
                    return (
                        !transportOmitsTransportFile(type) && (
                            <TransportFileInputs transport={type} />
                        )
                    );
                }}
            </FormDataConsumer>
        </SimpleForm>
    </Edit>
);

export default ReceiversEdit;
