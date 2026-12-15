import * as restaurantService from "../services/restaurant.service.js";
import * as adminService from "../services/admin.service.js";

export const getUsers = async (req, res, next) => {
  try {
    const users = await adminService.getAllUsers(req.query.role);
    return res.status(200).json({
      success: true,
      data: { users },
    });
  } catch (error) {
    next(error);
  }
};

export const getRestaurants = async (req, res, next) => {
  try {
    const restaurants = await restaurantService.getRestaurantsForAdmin(
      req.query.status
    );
    return res.status(200).json({
      success: true,
      data: { restaurants },
    });
  } catch (error) {
    next(error);
  }
};

export const approveRestaurant = async (req, res, next) => {
  try {
    const restaurant = await restaurantService.approveRestaurant(req.params.id);
    return res.status(200).json({
      success: true,
      message: "Restaurant approved successfully",
      data: { restaurant },
    });
  } catch (error) {
    next(error);
  }
};

export const rejectRestaurant = async (req, res, next) => {
  try {
    const restaurant = await restaurantService.rejectRestaurant(
      req.params.id,
      req.body?.reason
    );
    return res.status(200).json({
      success: true,
      message: "Restaurant rejected successfully",
      data: { restaurant },
    });
  } catch (error) {
    next(error);
  }
};
