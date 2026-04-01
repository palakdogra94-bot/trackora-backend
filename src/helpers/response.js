/**
 * Standardized API response helpers — mirrors Laravel's base Controller
 */

const success = (res, data, message = "Success", statusCode = 200) => {
  return res.status(statusCode).json({ success: true, message, data });
};

const error = (res, message = "Error", statusCode = 400, errors = null) => {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
};

/**
 * Convert Sequelize paginated result to Laravel-style paginator shape.
 * Sequelize doesn't have built-in pagination, so we implement it ourselves.
 */
const paginate = async (Model, options, page = 1, perPage = 20) => {
  const offset = (page - 1) * perPage;
  const { count, rows } = await Model.findAndCountAll({
    ...options,
    limit: perPage,
    offset,
  });

  return {
    current_page: page,
    data: rows,
    per_page: perPage,
    total: count,
    last_page: Math.ceil(count / perPage),
    from: offset + 1,
    to: offset + rows.length,
  };
};

const getPage = (req) => {
  const page = parseInt(req.query.page) || 1;
  return page > 0 ? page : 1;
};

module.exports = { success, error, paginate, getPage };
