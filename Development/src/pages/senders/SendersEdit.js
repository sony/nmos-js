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
import { useTheme } from '@mui/styles';
import ConnectionEditActions from '../../components/ConnectionEditActions';
import ConnectionEditToolbar from '../../components/ConnectionEditToolbar';
import ResourceTitle from '../../components/ResourceTitle';
import emphasizedPaper from '../../theme/emphasizedPaper';
import { ActivationModeInput } from '../../components/ActivationMode';
import TransportParamInput from '../../components/TransportParamInput';
import SenderTransportParamsCardsGrid from './SenderTransportParams';

const SendersEdit = () => {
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
                            label="Transportfile"
                            component={Link}
                            to={`${showPath}/transportfile`}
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
                label="Receiver ID"
                source="$staged.receiver_id"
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
            <SenderTransportParamsCardsGrid />
        </SimpleForm>
    </Edit>
);

export default SendersEdit;
