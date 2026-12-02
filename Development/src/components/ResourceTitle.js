import React from 'react';
import { useRecordContext, useResourceContext } from 'react-admin';
import inflection from 'inflection';

const ResourceTitle = props => {
    const resource = useResourceContext(props);
    const record = useRecordContext(props);
    const resourceName =
        props.resourceName ||
        inflection.transform(resource, ['singularize', 'titleize']);
    const recordLabel =
        props.recordLabel ||
        (record && (record.label || record.name || record.id));
    return (
        <span>
            {resourceName}
            {recordLabel ? ': ' + recordLabel : ''}
        </span>
    );
};

export default ResourceTitle;
