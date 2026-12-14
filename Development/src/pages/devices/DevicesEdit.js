import React, { Fragment, useEffect, useMemo, useState } from 'react';
import { Button, MenuItem, Paper, Tab, Tabs, TextField } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { cloneDeep, get, isEqual, setWith } from 'lodash';
import {
    Loading,
    ShowButton,
    ShowContextProvider,
    ShowView,
    SimpleShowLayout,
    TopToolbar,
    useCreatePath,
    useNotify,
    useRecordContext,
    useRefresh,
    useResourceContext,
    useShowController,
} from 'react-admin';
import { Link, useLocation, useNavigate } from 'react-router';
import { activationModeChoices } from '../../components/ActivationMode';
import ResourceTitle from '../../components/ResourceTitle';
import { FRIENDLY_PARAMETERS, useJSONSetting } from '../../settings';
import emphasizedPaper from '../../theme/emphasizedPaper';
import { ActivateImmediateIcon, ActivateScheduledIcon } from '../../icons';
import dataProvider from '../../dataProvider';
import ChannelMappingMatrix from './ChannelMappingMatrix';

const DevicesEditActions = ({ showPath }) => {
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
            <ShowButton
                label="Show"
                component={Link}
                to={`${showPath}/active_map`}
            />
        </TopToolbar>
    );
};

const DevicesEditView = () => {
    const record = useRecordContext();
    const resource = useResourceContext();
    const location = useLocation();
    const createPath = useCreatePath();
    const activeMap = get(record, '$active.map');
    const [draftMap, setDraftMap] = useState();
    const [activationMode, setActivationMode] = useState('activate_immediate');
    const [requestedTime, setRequestedTime] = useState('');
    const [activating, setActivating] = useState(false);
    const navigate = useNavigate();
    const notify = useNotify();
    const refresh = useRefresh();
    const theme = useTheme();
    const [friendlyFirst] = useJSONSetting(FRIENDLY_PARAMETERS, false);
    const scheduled = activationMode !== 'activate_immediate';

    // Seed the draft once, so that a refresh of the Device record while still
    // on Edit does not discard it. A later Edit visit remounts and seeds from
    // the map fetched after the last activation.
    useEffect(() => {
        if (activeMap && !draftMap) {
            setDraftMap(cloneDeep(activeMap));
        }
    }, [activeMap, draftMap]);

    const changed = useMemo(
        () => !isEqual(activeMap, draftMap),
        [activeMap, draftMap]
    );

    if (!record || !draftMap) return <Loading />;

    const showPath = createPath({ resource, id: record.id, type: 'show' });
    const editPath = createPath({ resource, id: record.id, type: 'edit' });

    const handleMap = (
        inputId,
        outputId,
        inputChannelIndex,
        outputChannelIndex
    ) => {
        setDraftMap(current => {
            const next = cloneDeep(current);
            setWith(
                next,
                [outputId, outputChannelIndex],
                inputId === null
                    ? { input: null, channel_index: null }
                    : {
                          input: inputId,
                          channel_index: Number(inputChannelIndex),
                      },
                Object
            );
            return next;
        });
    };

    const activate = async () => {
        setActivating(true);
        try {
            await dataProvider('UPDATE', resource, {
                id: record.id,
                data: {
                    ...record,
                    $active: { map: draftMap },
                    $activation: {
                        mode: activationMode,
                        requested_time: scheduled ? requestedTime : null,
                    },
                },
                previousData: record,
            });
            notify(
                scheduled
                    ? 'Channel Mapping activation scheduled'
                    : 'Channel Mapping activated',
                { type: 'info' }
            );
            refresh();
            // returning to Show unmounts this view, so leave `activating` set
            navigate(
                scheduled ? `${showPath}/activations` : `${showPath}/active_map`
            );
        } catch (error) {
            notify(error.toString(), { type: 'warning' });
            setActivating(false);
        }
    };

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
                            label="Active Map"
                            value={editPath}
                            component={Link}
                            to={`${showPath}/active_map`}
                        />
                        <Tab
                            label="Activations"
                            component={Link}
                            to={`${showPath}/activations`}
                        />
                    </Tabs>
                </Paper>
                <span style={{ flexGrow: 1 }} />
                <DevicesEditActions showPath={showPath} />
            </div>
            <ShowView title={<ResourceTitle />} actions={<Fragment />}>
                <SimpleShowLayout>
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                        }}
                    >
                        {/* POST /map/activations/ requires a mode. Null is a response value. */}
                        <TextField
                            label="Activation Mode"
                            margin="dense"
                            onChange={event => {
                                setActivationMode(event.target.value);
                                if (
                                    event.target.value === 'activate_immediate'
                                ) {
                                    setRequestedTime('');
                                }
                            }}
                            select
                            style={{
                                marginRight: theme.spacing(2),
                                minWidth: 240,
                            }}
                            value={activationMode}
                            variant="filled"
                        >
                            {activationModeChoices(friendlyFirst).map(mode => (
                                <MenuItem key={mode.id} value={mode.id}>
                                    {mode.name}
                                </MenuItem>
                            ))}
                        </TextField>
                        {scheduled && (
                            <TextField
                                label="Requested Time"
                                margin="dense"
                                onChange={event =>
                                    setRequestedTime(event.target.value)
                                }
                                onFocus={event => event.target.select()}
                                style={{ marginRight: theme.spacing(2) }}
                                value={requestedTime}
                                variant="filled"
                            />
                        )}
                        <Button
                            color="primary"
                            disabled={
                                !changed ||
                                activating ||
                                (scheduled && !requestedTime)
                            }
                            onClick={activate}
                            startIcon={
                                scheduled ? (
                                    <ActivateScheduledIcon />
                                ) : (
                                    <ActivateImmediateIcon />
                                )
                            }
                            variant="contained"
                        >
                            {scheduled ? 'Activate Scheduled' : 'Activate'}
                        </Button>
                    </div>
                    <ChannelMappingMatrix
                        record={record}
                        isShow={false}
                        mapping={draftMap}
                        handleMap={handleMap}
                    />
                </SimpleShowLayout>
            </ShowView>
        </>
    );
};

const DevicesEdit = props => {
    const controllerProps = useShowController(props);
    return (
        <ShowContextProvider value={controllerProps}>
            <DevicesEditView />
        </ShowContextProvider>
    );
};

export default DevicesEdit;
