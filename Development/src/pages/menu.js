import React, { forwardRef } from 'react';
import { NavLink } from 'react-router-dom';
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
import { makeStyles } from '@mui/styles';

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

const NavLinkRef = forwardRef(
    ({ activeClassName, className, ...props }, ref) => (
        <NavLink
            ref={ref}
            className={({ isActive }) =>
                isActive ? `${className} ${activeClassName}` : className
            }
            {...props}
        />
    )
);

const useStyles = makeStyles(theme => ({
    root: {
        paddingLeft: '24px',
        borderLeftWidth: '3px',
        borderLeftStyle: 'solid',
        borderLeftColor: 'transparent',
        // wide enough that the closed sidebar shows only the icon
        '& $icon': {
            minWidth: 56,
        },
    },
    active: {
        borderLeftColor: theme.palette.primary.main,
        color: theme.palette.primary.main,
        '& $icon': {
            color: theme.palette.primary.main,
        },
    },
    icon: {},
}));

const CustomMenuItem = ({ to, icon, label = labelize(to), ...props }) => {
    const classes = useStyles();
    return (
        <MenuItem
            component={NavLinkRef}
            to={to}
            className={classes.root}
            activeClassName={classes.active}
            {...props}
        >
            <ListItemIcon className={classes.icon}>{icon}</ListItemIcon>
            <ListItemText
                primary={label}
                primaryTypographyProps={{ noWrap: true }}
            />
        </MenuItem>
    );
};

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
