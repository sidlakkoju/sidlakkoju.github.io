use super::*;

#[no_mangle]
pub extern "C" fn init(width: f32, height: f32) {
    WORLD.with_borrow_mut(|world| {
        world.cx = width * 0.5;
        world.cy = height * 0.5;
        world.bodies = initial_bodies(world.cx, world.cy);
    });
}

#[no_mangle]
pub extern "C" fn resize(width: f32, height: f32) {
    WORLD.with_borrow_mut(|world| world.recenter(vec2(width, height)));
}

#[no_mangle]
pub extern "C" fn advance(dt: f32) {
    WORLD.with_borrow_mut(|world| world.advance(dt));
}

#[no_mangle]
pub extern "C" fn pointer(x: f32, y: f32, action: i32) {
    WORLD.with_borrow_mut(|world| match action {
        0 => world.press(vec2(x, y)),
        1 => world.drag_to(vec2(x, y)),
        _ => world.drag = Drag::None,
    });
}

#[no_mangle]
pub extern "C" fn body_color(i: i32) -> u32 {
    WORLD.with_borrow(|world| world.bodies.get(i as usize).map_or(0, |body| body.color))
}

#[no_mangle]
pub extern "C" fn tip_x(i: i32) -> f32 {
    with_body(i, |body| velocity_tip(body).x)
}

#[no_mangle]
pub extern "C" fn tip_y(i: i32) -> f32 {
    with_body(i, |body| velocity_tip(body).y)
}
