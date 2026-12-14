import React from 'react';
import { NavLink } from 'react-router';
import {
    Divider,
    ListItemIcon,
    ListItemText,
    MenuItem,
    MenuList,
} from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import GridOnIcon from '@mui/icons-material/GridOnSharp';
import SettingsIcon from '@mui/icons-material/Settings';

import {
    DeviceIcon,
    FlowIcon,
    NodeIcon,
    ReceiverIcon,
    RegistryIcon,
    RegistryLogsIcon,
    SenderIcon,
    SourceIcon,
    SubscriptionIcon,
} from '../icons';

import labelize from '../components/labelize';

// NavLink adds the active class to the className that MenuItem gives it
const CustomMenuItem = ({ to, icon, label = labelize(to), ...props }) => (
    <MenuItem
        component={NavLink}
        to={to}
        sx={theme => ({
            paddingLeft: '24px',
            borderLeftWidth: '3px',
            borderLeftStyle: 'solid',
            borderLeftColor: 'transparent',
            // wide enough that the closed sidebar shows only the icon
            '& .MuiListItemIcon-root': {
                minWidth: 56,
            },
            '&.active': {
                borderLeftColor: theme.palette.primary.main,
                color: theme.palette.primary.main,
                '& .MuiListItemIcon-root': {
                    color: theme.palette.primary.main,
                },
            },
        })}
        {...props}
    >
        <ListItemIcon>{icon}</ListItemIcon>
        <ListItemText
            primary={label}
            primaryTypographyProps={{ noWrap: true }}
        />
    </MenuItem>
);

const CustomMenu = () => {
    return (
        <MenuList>
            <CustomMenuItem to={'/'} end icon={<HomeIcon />} label={'Home'} />
            <CustomMenuItem to={'/settings'} icon={<SettingsIcon />} />
            <Divider />
            <CustomMenuItem to={'/nodes'} icon={<NodeIcon />} />
            <CustomMenuItem to={'/devices'} icon={<DeviceIcon />} />
            <CustomMenuItem to={'/sources'} icon={<SourceIcon />} />
            <CustomMenuItem to={'/flows'} icon={<FlowIcon />} />
            <CustomMenuItem to={'/senders'} icon={<SenderIcon />} />
            <CustomMenuItem to={'/receivers'} icon={<ReceiverIcon />} />
            <CustomMenuItem to={'/connections'} icon={<GridOnIcon />} />
            <CustomMenuItem to={'/subscriptions'} icon={<SubscriptionIcon />} />
            <Divider />
            <CustomMenuItem
                to={'/queryapis'}
                icon={<RegistryIcon />}
                label="Query APIs"
            />
            <CustomMenuItem to={'/logs'} icon={<RegistryLogsIcon />} />
        </MenuList>
    );
};

export default CustomMenu;
