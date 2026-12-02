import React from 'react';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
} from '@mui/material';
import { useRecordContext } from 'react-admin';
import { get, isEmpty, map } from 'lodash';
import { Parameter } from './ParameterRegisters';

export const ObjectField = props => {
    const record = useRecordContext(props);
    const { register, source } = props;
    // no table at all for empty objects
    return (
        !isEmpty(get(record, source)) && (
            <Table size="small">
                <TableHead>
                    <TableRow>
                        <TableCell>Name</TableCell>
                        <TableCell>
                            {map(get(record, source)).some(Array.isArray)
                                ? 'Values'
                                : 'Value'}
                        </TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {map(get(record, source), (value, key) => (
                        <TableRow key={key} style={{ fontSize: '14px' }}>
                            <TableCell>
                                <Parameter register={register} value={key} />
                            </TableCell>
                            {Array.isArray(value) ? (
                                <TableCell style={{ whiteSpace: 'pre-line' }}>
                                    {value.join('\n')}
                                </TableCell>
                            ) : (
                                <TableCell>{value}</TableCell>
                            )}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        )
    );
};

export default ObjectField;
