import * as restaurantService from "../services/restaurant.service.js";

export const getRestaurants = async (req, res, next) => {
  try {
    const restaurants = await restaurantService.getApprovedRestaurants();
    return res.status(200).json({
      success: true,
      data: { restaurants },
    });
  } catch (error) {
    next(error);
  }
};

export const getRestaurant = async (req, res, next) => {
  try {
    const restaurant = await restaurantService.getRestaurantById(
      req.params.id,
      req.user
    );
    return res.status(200).json({
      success: true,
      data: { restaurant },
    });
  } catch (error) {
    next(error);
  }
};
