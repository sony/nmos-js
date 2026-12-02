import React from 'react';
import { useTheme } from '@mui/material/styles';
import {
    BooleanInput,
    Create,
    ListButton,
    NumberInput,
    SaveButton,
    SelectInput,
    SimpleForm,
    Toolbar,
    TopToolbar,
} from 'react-admin';
import { useWatch } from 'react-hook-form';
import PublishIcon from '@mui/icons-material/Publish';
import ObjectInput from '../../components/ObjectInput';

// 13px is the small button, the same size as the empty word.
const menuWordStyle = (selected, color) => ({
    fontSize: 13,
    fontWeight: selected ? 600 : 400,
    color: selected ? color : undefined,
});

const EmptyResourcePath = () => {
    const theme = useTheme();
    const value = useWatch({ name: 'resource_path' });
    const selected = value == null || value === '';
    return (
        <span style={menuWordStyle(selected, theme.palette.primary.main)}>
            empty
        </span>
    );
};

const SubscriptionsCreateActions = () => (
    <TopToolbar>
        <ListButton />
    </TopToolbar>
);

const SubscriptionsCreate = () => (
    <Create actions={<SubscriptionsCreateActions />} redirect="show">
        <SimpleForm
            defaultValues={{ params: {} }}
            toolbar={
                <Toolbar>
                    <SaveButton icon={<PublishIcon />} alwaysEnable />
                </Toolbar>
            }
        >
            <SelectInput
                source="resource_path"
                label="Resource Path"
                choices={[
                    { id: '/nodes', name: '/nodes' },
                    { id: '/devices', name: '/devices' },
                    { id: '/sources', name: '/sources' },
                    { id: '/flows', name: '/flows' },
                    { id: '/senders', name: '/senders' },
                    { id: '/receivers', name: '/receivers' },
                ]}
                emptyText={<EmptyResourcePath />}
                defaultValue=""
                parse={value => value}
                // A select shows nothing for "" unless displayEmpty, so the
                // empty row would not appear in the closed field. The label
                // then stays up.
                SelectProps={{ displayEmpty: true }}
                InputLabelProps={{ shrink: true }}
            />
            <NumberInput
                source="max_update_rate_ms"
                label="Max Update Rate (ms)"
                defaultValue={100}
            />
            <ObjectInput source="params" />
            <BooleanInput source="persist" defaultValue={true} />
        </SimpleForm>
    </Create>
);

export default SubscriptionsCreate;
