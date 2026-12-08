'use client';

import * as React from 'react';
import type { NebaColor, NebaDensity, NebaOrientation, NebaSize } from '../types.js';

/**
 * What a menu item inherits from the menu around it.
 *
 * The same arrangement `ButtonGroup` uses, and for the same reason: `size`,
 * `color` and `density` are properties of the *menu*, not of any one row in it,
 * and passing them per item would be three chances per row to get one wrong —
 * with a silent failure, a menu where the fourth item is a size bigger.
 *
 * It lives in `internal/` rather than in `Menu.tsx` because a submenu is a menu
 * inside a menu and a context menu is the same rows hung off a right-click, so
 * three components read this and none of them should have to import the others.
 */
export interface MenuContextValue {
  size: NebaSize;
  color: NebaColor;
  density: NebaDensity;
  /**
   * Which way the bar runs, set only by a Menubar. A menu on a vertical bar
   * opens beside it rather than downward over the next word.
   */
  orientation?: NebaOrientation;
  /**
   * Whether a closed popup stays in the DOM, set by the menu a submenu is
   * inside, so the rows one level down are kept along with the rest.
   */
  keepMounted?: boolean;
  /**
   * Called by a row that keeps a state of its own: an uncontrolled
   * `MenuCheckboxItem` or `MenuRadioGroup`. Its state lives in the popup, and a
   * popup that unmounts on closing would start it over at every opening, so
   * the menu it is in keeps its rows mounted from then on, and so does every
   * menu around that one.
   */
  holdRows?: () => void;
}

export const MenuContext = React.createContext<MenuContextValue>({
  size: 'md',
  color: 'primary',
  density: 'default'
});
