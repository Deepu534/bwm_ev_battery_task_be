const { Prisma } = require('@prisma/client');

const { prisma } = require('../config/database');
const { STRING_FIELDS, NUMBER_FIELDS, DECIMAL_FIELDS, DATE_FIELDS, STRING, NUMBER, DECIMAL, DATE } = require('../constants/fieldTypes');
const { CONTAINS, NOT_CONTAINS, EQUALS, NOT_EQUAL, STARTS_WITH, ENDS_WITH, IS_EMPTY, BLANK, GREATER_THAN, LESS_THAN, GREATER_THAN_OR_EQUAL, LESS_THAN_OR_EQUAL } = require('../constants/operators');

class EvMetricsService {
  async getAll(filters = {}, search = null, sorting = {}, pagination = {}) {
    const where = this._buildWhereClause(filters, search);
    const orderBy = this._buildOrderBy(sorting);

    let limit = pagination.limit || 50;
    let offset = pagination.offset;

    if (pagination.page && !offset) {
      offset = (pagination.page - 1) * limit;
    }

    const total = await prisma.evMetrics.count({ where });

    const queryOptions = {
      where,
      orderBy
    };

    if (limit) {
      queryOptions.take = limit;
      if (offset) {
        queryOptions.skip = offset;
      }
    }

    const data = await prisma.evMetrics.findMany(queryOptions);

    return {
      data: data.map(record => this._formatResponse(record)),
      pagination: {
        total,
        limit: limit || total,
        offset: offset || 0,
        page: pagination.page || (offset ? Math.floor(offset / limit) + 1 : 1),
        totalPages: limit ? Math.ceil(total / limit) : 1
      }
    };
  }

  async getById(id) {
    const record = await prisma.evMetrics.findUnique({
      where: { id: parseInt(id) }
    });
    return record ? this._formatResponse(record) : null;
  }

  async delete(id) {
    try {
      return await prisma.evMetrics.delete({
        where: { id: parseInt(id) }
      });
    } catch (error) {
      if (error.code === 'P2025') {
        return null;
      }
      throw error;
    }
  }

  _buildWhereClause(filters, search) {
    const filterConditions = [];

    if (search && search.trim()) {
      const searchTerm = search.trim();
      filterConditions.push({
        OR: [
          { Brand: { contains: searchTerm } },
          { Model: { contains: searchTerm } },
          { Segment: { contains: searchTerm } },
          { BodyStyle: { contains: searchTerm } },
          { PowerTrain: { contains: searchTerm } },
          { PlugType: { contains: searchTerm } }
        ]
      });
    }

    for (const [field, filterConfig] of Object.entries(filters)) {
      if (!filterConfig) continue;

      const condition = this._processFilterConfig(field, filterConfig);
      if (condition) {
        filterConditions.push(condition);
      }
    }

    return this._combineFilterConditions(filterConditions);
  }

  _processFilterConfig(field, filterConfig) {
    const mappedField = this._mapFieldName(field);

    if (this._isMultipleConditionsWithOperator(filterConfig)) {
      return this._buildMultipleConditions(mappedField, filterConfig.conditions, filterConfig.operator);
    }

    if (Array.isArray(filterConfig)) {
      return this._buildMultipleConditions(mappedField, filterConfig, 'AND');
    }

    if (this._isSingleFilter(filterConfig)) {
      const fieldFilter = this._buildFieldFilter(mappedField, filterConfig);
      return fieldFilter || null;
    }

    if (typeof filterConfig !== 'object') {
      return { [mappedField]: filterConfig };
    }

    return null;
  }

  _isMultipleConditionsWithOperator(filterConfig) {
    return (
      typeof filterConfig === 'object' &&
      Array.isArray(filterConfig.conditions) &&
      filterConfig.conditions.length > 0
    );
  }

  _isSingleFilter(filterConfig) {
    return (
      typeof filterConfig === 'object' &&
      filterConfig.operator !== undefined &&
      !filterConfig.conditions
    );
  }

  _buildMultipleConditions(field, filters, operator = 'AND') {
    const fieldFilters = filters
      .filter(filter => filter && filter.operator !== undefined)
      .map(filter => this._buildFieldFilter(field, filter))
      .filter(filter => filter !== null);

    if (fieldFilters.length === 0) return null;
    if (fieldFilters.length === 1) return fieldFilters[0];

    const normalizedOperator = operator?.toUpperCase() === 'OR' ? 'OR' : 'AND';
    return { [normalizedOperator]: fieldFilters };
  }

  _combineFilterConditions(filterConditions) {
    if (filterConditions.length === 0) return {};
    if (filterConditions.length === 1) return filterConditions[0];
    return { AND: filterConditions };
  }

  _buildFieldFilter(field, filter) {
    const { operator, value } = filter;
    const fieldType = this._getFieldType(field);

    switch (operator) {
      case CONTAINS:
        if (fieldType === STRING) {
          return { [field]: { contains: value } };
        }
        break;

      case NOT_CONTAINS:
        if (fieldType === STRING) {
          return { [field]: { not: { contains: value } } };
        }
        break;

      case EQUALS:
        if (fieldType === STRING) {
          return { [field]: value };
        } else {
          return { [field]: this._parseValue(value, fieldType) };
        }

      case NOT_EQUAL:
        if (fieldType === STRING) {
          return { [field]: { not: value } };
        } else {
          return { [field]: { not: this._parseValue(value, fieldType) } };
        }

      case STARTS_WITH:
        if (fieldType === STRING) {
          return { [field]: { startsWith: value } };
        }
        break;

      case ENDS_WITH:
        if (fieldType === STRING) {
          return { [field]: { endsWith: value } };
        }
        break;

      case IS_EMPTY:
      case BLANK:
        return { [field]: null };

      case GREATER_THAN:
        if (fieldType === NUMBER || fieldType === DECIMAL) {
          return { [field]: { gt: this._parseValue(value, fieldType) } };
        }
        break;

      case LESS_THAN:
        if (fieldType === NUMBER || fieldType === DECIMAL) {
          return { [field]: { lt: this._parseValue(value, fieldType) } };
        }
        break;

      case GREATER_THAN_OR_EQUAL:
        if (fieldType === NUMBER || fieldType === DECIMAL) {
          return { [field]: { gte: this._parseValue(value, fieldType) } };
        }
        break;

      case LESS_THAN_OR_EQUAL:
        if (fieldType === NUMBER || fieldType === DECIMAL) {
          return { [field]: { lte: this._parseValue(value, fieldType) } };
        }
        break;

      default:
        return null;
    }

    return null;
  }

  _mapFieldName(field) {
    const fieldMap = {
      id: 'id',
      brand: 'Brand',
      model: 'Model',
      segment: 'Segment',
      bodyStyle: 'BodyStyle',
      powerTrain: 'PowerTrain',
      plugType: 'PlugType',
      rapidCharge: 'RapidCharge',
      acceleration: 'AccelSec',
      topSpeed: 'TopSpeed_KmH',
      range: 'Range_Km',
      efficiency: 'Efficiency_WhKm',
      fastCharge: 'FastCharge_KmH',
      seats: 'Seats',
      price: 'PriceEuro',
      date: 'Date'
    };

    return fieldMap[field] || field;
  }

  _getFieldType(field) {
    if (STRING_FIELDS.includes(field)) return STRING;
    if (NUMBER_FIELDS.includes(field)) return NUMBER;
    if (DECIMAL_FIELDS.includes(field)) return DECIMAL;
    if (DATE_FIELDS.includes(field)) return DATE;

    return STRING;
  }

  _parseValue(value, fieldType) {
    if (fieldType === NUMBER) {
      return parseInt(value, 10);
    }
    if (fieldType === DECIMAL) {
      return new Prisma.Decimal(value);
    }
    if (fieldType === DATE) {
      return new Date(value);
    }
    return value;
  }

  _buildOrderBy(sorting = {}) {
    if (sorting.field) {
      const field = this._mapFieldName(sorting.field);
      const direction = sorting.direction === 'desc' ? 'desc' : 'asc';
      return [{ [field]: direction }];
    }

    return [{ Brand: 'asc' }, { Model: 'asc' }];
  }

  _formatResponse(record) {
    const { created_at, updated_at, ...rest } = record;

    return {
      id: rest.id,
      brand: rest.Brand,
      model: rest.Model,
      segment: rest.Segment,
      bodyStyle: rest.BodyStyle,
      powerTrain: rest.PowerTrain,
      plugType: rest.PlugType,
      rapidCharge: rest.RapidCharge,
      acceleration: rest.AccelSec ? parseFloat(rest.AccelSec.toString()) : rest.AccelSec,
      topSpeed: rest.TopSpeed_KmH,
      range: rest.Range_Km,
      efficiency: rest.Efficiency_WhKm,
      fastCharge: rest.FastCharge_KmH,
      seats: rest.Seats,
      price: rest.PriceEuro ? parseFloat(rest.PriceEuro.toString()) : rest.PriceEuro,
      date: rest.Date ? new Date(rest.Date).toISOString().split('T')[0] : rest.Date
    };
  }
}

module.exports = new EvMetricsService();

