import React from 'react';
import {
    ListButton,
    TopToolbar,
    useRecordContext,
    useResourceContext,
} from 'react-admin';
import RawButton from './RawButton';

const ResourceShowActions = () => {
    const record = useRecordContext();
    const resource = useResourceContext();
    return (
        <TopToolbar>
            {record ? <RawButton record={record} resource={resource} /> : null}
            <ListButton title={'Return to /' + resource} />
        </TopToolbar>
    );
};

export default ResourceShowActions;
