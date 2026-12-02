import React from 'react';
import { useRecordContext, useResourceContext } from 'react-admin';
import { transform } from 'inflection';

const ResourceTitle = props => {
    const resource = useResourceContext(props);
    const record = useRecordContext(props);
    const resourceName =
        props.resourceName || transform(resource, ['singularize', 'titleize']);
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
