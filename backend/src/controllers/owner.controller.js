import * as restaurantService from "../services/restaurant.service.js";

export const getMyRestaurant = async (req, res, next) => {
  try {
    const restaurant = await restaurantService.getOwnerRestaurant(req.user.userId);
    return res.status(200).json({
      success: true,
      data: { restaurant },
    });
  } catch (error) {
    next(error);
  }
};

export const updateMyRestaurant = async (req, res, next) => {
  try {
    const restaurant = await restaurantService.updateOwnerRestaurant(
      req.user.userId,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: "Restaurant updated successfully",
      data: { restaurant },
    });
  } catch (error) {
    next(error);
  }
};

export const getMyOrders = async (req, res, next) => {
  try {
    const { page, limit } = req.query;
    const result = await restaurantService.getOwnerOrders(req.user.userId, {
      page,
      limit,
    });
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
