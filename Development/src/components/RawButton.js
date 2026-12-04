import React from 'react';
import { Button, useRecordContext, useResourceContext } from 'react-admin';
import JsonIcon from '../icons/JsonIcon';
import { resourceUrl } from '../dataProvider';

const RawButton = props => {
    const record = useRecordContext(props);
    const resource = useResourceContext(props);
    const url = resourceUrl(resource, `/${record.id}`);
    return (
        <Button
            label={'Raw'}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            title={`View raw\n${url}`}
        >
            <JsonIcon />
        </Button>
    );
};

export default RawButton;
